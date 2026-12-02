import "server-only";

import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";

/** URLs assinadas curtas: o suficiente para abrir/baixar, nunca permanentes. */
export const SIGNED_URL_TTL_SECONDS = 5 * 60;

export type LibraryBucket = "library-files" | "library-audio" | "library-covers";

/**
 * Redireciona para uma URL assinada temporária do Storage. Só deve ser chamada
 * DEPOIS de conferir, com o cliente da sessão (RLS), que o conteúdo pode ser
 * visto por quem pediu (publicado, ou equipe da Biblioteca).
 */
export async function redirectToSignedObject(
  bucket: LibraryBucket,
  path: string,
  opts: { downloadName?: string } = {},
): Promise<NextResponse> {
  const { data, error } = await getAdminSupabase()
    .storage.from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS, opts.downloadName ? { download: opts.downloadName } : undefined);
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: { code: "not_found", message: "Arquivo indisponível." } }, { status: 404 });
  }
  const response = NextResponse.redirect(data.signedUrl, 302);
  // O navegador pode reaproveitar o redirecionamento por menos tempo que a validade da URL.
  response.headers.set("Cache-Control", "private, max-age=240");
  return response;
}

/** Lê os primeiros bytes de um objeto (para conferir a assinatura do formato). */
export async function readObjectHead(bucket: LibraryBucket, path: string, length = 16): Promise<Uint8Array | null> {
  const { data } = await getAdminSupabase().storage.from(bucket).createSignedUrl(path, 60);
  if (!data?.signedUrl) return null;
  const response = await fetch(data.signedUrl, { headers: { Range: `bytes=0-${length - 1}` }, cache: "no-store" });
  if (!response.ok) return null;
  return new Uint8Array(await response.arrayBuffer()).slice(0, length);
}

export function notFound(): NextResponse {
  return NextResponse.json({ error: { code: "not_found", message: "Conteúdo não encontrado." } }, { status: 404 });
}
