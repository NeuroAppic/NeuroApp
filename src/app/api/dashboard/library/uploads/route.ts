import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth/dal";
import { assertSameOrigin, jsonError } from "@/lib/http";
import { checkFileMeta, extensionOf, matchesSignature, safeDisplayName, UPLOAD_RULES } from "@/lib/library/files";
import { readObjectHead } from "@/lib/library/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const bodySchema = z.object({
  target: z.enum(["activity-file", "media-audio", "media-cover"]),
  parentId: z.string().regex(UUID),
  path: z.string().max(200),
  fileName: z.string().min(1).max(200),
});

/**
 * Confirma um arquivo que a equipe acabou de enviar ao Storage.
 *
 * O navegador envia o arquivo direto ao bucket privado (as políticas só
 * permitem quem gerencia a Biblioteca, e o bucket limita tipo e tamanho).
 * Aqui o servidor confere de novo: permissão, caminho, extensão, tipo,
 * tamanho real e a ASSINATURA BINÁRIA do conteúdo. Se algo não bate, o objeto
 * é apagado. Só então o arquivo é ligado à atividade/música, com a sessão de
 * quem enviou (RLS + auditoria com o autor).
 */
export async function POST(request: NextRequest) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const session = await getStaffSession();
  if (!session?.canManageLibrary) return jsonError(403, "forbidden", "Você não tem permissão para gerenciar a Biblioteca.");

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_input", "Dados do envio inválidos.");
  const { target, parentId, path, fileName } = parsed.data;
  const rules = UPLOAD_RULES[target];
  const ext = extensionOf(fileName);
  const pathPattern = new RegExp(`^${parentId}/[0-9a-f-]{36}\\.${ext}$`);
  if (!ext || !pathPattern.test(path)) return jsonError(400, "invalid_path", "Caminho do arquivo inválido.");

  const supabase = await getServerSupabase();
  const admin = getAdminSupabase();
  const discard = async (status: number, message: string) => {
    await admin.storage.from(rules.bucket).remove([path]);
    return jsonError(status, "invalid_file", message);
  };

  // O item precisa existir e estar visível para quem envia (RLS de gestão).
  const parentTable = target === "activity-file" ? "library_activities" : "library_media";
  const { data: parent } = await supabase
    .from(parentTable)
    .select(target === "activity-file" ? "id" : "id, kind, source, audio_path, cover_path")
    .eq("id", parentId)
    .maybeSingle();
  if (!parent) return discard(404, "Conteúdo não encontrado.");
  if (target === "media-audio") {
    const media = parent as unknown as { kind: string; source: string };
    if (media.kind !== "music" || media.source !== "audio_file") {
      return discard(400, "Este item não usa arquivo de áudio.");
    }
  }

  const { data: info, error: infoError } = await admin.storage.from(rules.bucket).info(path);
  if (infoError || !info) return jsonError(404, "not_uploaded", "O arquivo não chegou ao armazenamento. Tente de novo.");

  const meta = checkFileMeta(target, { name: fileName, type: info.contentType ?? "", size: info.size ?? 0 });
  if (!meta.ok) return discard(422, meta.message);
  const head = await readObjectHead(rules.bucket, path);
  if (!head || !matchesSignature(meta.type.signature, head)) {
    return discard(422, "O conteúdo do arquivo não corresponde ao formato informado.");
  }

  if (target === "activity-file") {
    const { count } = await supabase
      .from("library_activity_files")
      .select("id", { count: "exact", head: true })
      .eq("activity_id", parentId);
    const { data: row, error } = await supabase
      .from("library_activity_files")
      .insert({
        activity_id: parentId,
        storage_path: path,
        file_name: safeDisplayName(fileName),
        mime_type: meta.type.mime,
        size_bytes: info.size,
        sort_order: count ?? 0,
      })
      .select("id, activity_id, storage_path, file_name, mime_type, size_bytes, sort_order, created_at")
      .single();
    if (error) return discard(400, "Não foi possível registrar o arquivo.");
    return NextResponse.json({ file: row });
  }

  // Áudio ou capa: substitui o anterior (o arquivo antigo é apagado depois).
  const media = parent as unknown as { audio_path: string | null; cover_path: string | null };
  const previous = target === "media-audio" ? media.audio_path : media.cover_path;
  const patch = target === "media-audio" ? { audio_path: path, audio_mime: meta.type.mime } : { cover_path: path };
  const { error } = await supabase.from("library_media").update(patch).eq("id", parentId);
  if (error) return discard(400, "Não foi possível registrar o arquivo.");
  if (previous && previous !== path) await admin.storage.from(rules.bucket).remove([previous]);
  return NextResponse.json({ path });
}
