import type { NextRequest } from "next/server";
import { notFound, redirectToSignedObject } from "@/lib/library/server";
import { getServerSupabase } from "@/lib/supabase/server";

/**
 * Capa ou áudio de um vídeo/música da Biblioteca, por URL assinada temporária.
 * O RLS limita o público a itens PUBLICADOS. Áudio nunca é oferecido para
 * download aqui: só reprodução no player.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/library/media/[id]/[asset]">) {
  const { id, asset } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || (asset !== "audio" && asset !== "cover")) return notFound();
  const supabase = await getServerSupabase();
  const { data: item } = await supabase
    .from("library_media")
    .select("audio_path, cover_path")
    .eq("id", id)
    .maybeSingle();
  const path = asset === "audio" ? item?.audio_path : item?.cover_path;
  if (!path) return notFound();
  return redirectToSignedObject(asset === "audio" ? "library-audio" : "library-covers", path as string);
}
