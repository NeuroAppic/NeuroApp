import { NextResponse, type NextRequest } from "next/server";
import { getStaffSession } from "@/lib/auth/dal";
import { assertSameOrigin, jsonError } from "@/lib/http";
import { getServerSupabase } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Exclusão definitiva de conteúdo da Biblioteca (a interface pede confirmação).
 * Apaga primeiro os arquivos do Storage e depois o registro, com a sessão de
 * quem exclui: o RLS confere a permissão de novo e a auditoria guarda o autor.
 *   /api/dashboard/library/activities/<id>  atividade e todos os anexos
 *   /api/dashboard/library/media/<id>       vídeo ou música (capa e áudio)
 *   /api/dashboard/library/files/<id>       um anexo de atividade
 *   /api/dashboard/library/cover/<id>       só a capa de um vídeo/música
 */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/dashboard/library/[type]/[id]">) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const session = await getStaffSession();
  if (!session?.canManageLibrary) return jsonError(403, "forbidden", "Você não tem permissão para gerenciar a Biblioteca.");
  const { type, id } = await ctx.params;
  if (!UUID.test(id)) return jsonError(404, "not_found", "Conteúdo não encontrado.");
  const supabase = await getServerSupabase();

  if (type === "activities") {
    const { data: activity } = await supabase.from("library_activities").select("id").eq("id", id).maybeSingle();
    if (!activity) return jsonError(404, "not_found", "Atividade não encontrada.");
    const { data: files } = await supabase.from("library_activity_files").select("storage_path").eq("activity_id", id);
    const paths = (files ?? []).map((f) => f.storage_path as string);
    if (paths.length > 0) {
      const { error } = await supabase.storage.from("library-files").remove(paths);
      if (error) return jsonError(502, "storage_error", "Não foi possível apagar os arquivos. Tente de novo.");
    }
    const { error } = await supabase.from("library_activities").delete().eq("id", id);
    if (error) return jsonError(400, "delete_failed", "Não foi possível excluir.");
    return NextResponse.json({ ok: true });
  }

  if (type === "files") {
    const { data: file } = await supabase.from("library_activity_files").select("storage_path").eq("id", id).maybeSingle();
    if (!file) return jsonError(404, "not_found", "Arquivo não encontrado.");
    const { error: storageError } = await supabase.storage.from("library-files").remove([file.storage_path as string]);
    if (storageError) return jsonError(502, "storage_error", "Não foi possível apagar o arquivo. Tente de novo.");
    const { error } = await supabase.from("library_activity_files").delete().eq("id", id);
    if (error) return jsonError(400, "delete_failed", "Não foi possível excluir.");
    return NextResponse.json({ ok: true });
  }

  if (type === "media" || type === "cover") {
    const { data: item } = await supabase
      .from("library_media")
      .select("audio_path, cover_path")
      .eq("id", id)
      .maybeSingle();
    if (!item) return jsonError(404, "not_found", "Conteúdo não encontrado.");
    if (item.cover_path) {
      const { error } = await supabase.storage.from("library-covers").remove([item.cover_path as string]);
      if (error) return jsonError(502, "storage_error", "Não foi possível apagar a capa. Tente de novo.");
    }
    if (type === "cover") {
      const { error } = await supabase.from("library_media").update({ cover_path: null }).eq("id", id);
      if (error) return jsonError(400, "delete_failed", "Não foi possível remover a capa.");
      return NextResponse.json({ ok: true });
    }
    if (item.audio_path) {
      const { error } = await supabase.storage.from("library-audio").remove([item.audio_path as string]);
      if (error) return jsonError(502, "storage_error", "Não foi possível apagar o áudio. Tente de novo.");
    }
    const { error } = await supabase.from("library_media").delete().eq("id", id);
    if (error) return jsonError(400, "delete_failed", "Não foi possível excluir.");
    return NextResponse.json({ ok: true });
  }

  return jsonError(404, "not_found", "Conteúdo não encontrado.");
}
