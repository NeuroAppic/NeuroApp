import type { NextRequest } from "next/server";
import { notFound, redirectToSignedObject } from "@/lib/library/server";
import { getServerSupabase } from "@/lib/supabase/server";

/**
 * Abre ou baixa um anexo de atividade.
 * A consulta usa a sessão de quem pede: pelo RLS, o público só encontra anexos
 * de atividades PUBLICADAS; a equipe da Biblioteca também vê rascunhos (prévia).
 * Só então o servidor gera uma URL assinada de 5 minutos.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/library/files/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  const supabase = await getServerSupabase();
  const { data: file } = await supabase
    .from("library_activity_files")
    .select("storage_path, file_name")
    .eq("id", id)
    .maybeSingle();
  if (!file) return notFound();
  const download = request.nextUrl.searchParams.get("download") === "1";
  return redirectToSignedObject("library-files", file.storage_path as string, {
    downloadName: download ? (file.file_name as string) : undefined,
  });
}
