/**
 * Links do YouTube da Biblioteca.
 *
 * A equipe cola um endereço; guardamos apenas o IDENTIFICADOR validado e
 * montamos nós mesmos o endereço oficial de incorporação, no domínio
 * youtube-nocookie.com (modo de privacidade aprimorada). Nunca aceitamos
 * HTML, iframe ou endereço livre.
 * Referência: https://developers.google.com/youtube/player_parameters
 */

export type YouTubeRef = { kind: "video" | "playlist"; id: string };

export const YOUTUBE_EMBED_ORIGIN = "https://www.youtube-nocookie.com";
export const YOUTUBE_KIDS_URL = "https://www.youtubekids.com/";

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID = /^[A-Za-z0-9_-]{12,64}$/;
const HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

export function isValidVideoId(id: string): boolean {
  return VIDEO_ID.test(id);
}

export function isValidPlaylistId(id: string): boolean {
  return PLAYLIST_ID.test(id);
}

/**
 * Lê um endereço de vídeo ou playlist do YouTube. Devolve null para qualquer
 * coisa fora dos domínios oficiais ou com identificador inválido.
 */
export function parseYouTubeUrl(input: string): YouTubeRef | null {
  const raw = input.trim();
  if (raw.length === 0 || raw.length > 500) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (!HOSTS.has(host)) return null;

  const segments = url.pathname.split("/").filter(Boolean);
  const list = url.searchParams.get("list");

  let videoId: string | null = null;
  if (host === "youtu.be") {
    videoId = segments[0] ?? null;
  } else if (segments[0] === "watch") {
    videoId = url.searchParams.get("v");
  } else if (["embed", "shorts", "live", "v"].includes(segments[0] ?? "") && segments[1] !== "videoseries") {
    videoId = segments[1] ?? null;
  }

  // Um link de vídeo com &list= é tratado como o vídeo (o que a pessoa vê na tela).
  if (videoId) return isValidVideoId(videoId) ? { kind: "video", id: videoId } : null;

  const isPlaylistPage = segments[0] === "playlist" || (segments[0] === "embed" && segments[1] === "videoseries");
  if (isPlaylistPage && list) return isValidPlaylistId(list) ? { kind: "playlist", id: list } : null;
  return null;
}

/**
 * Endereço de incorporação. Sem reprodução automática (só depois de um toque),
 * sem anotações e com sugestões ao final limitadas ao mesmo canal (rel=0 —
 * o YouTube não permite desativá-las por completo).
 */
export function youTubeEmbedUrl(ref: YouTubeRef, opts: { autoplay?: boolean } = {}): string {
  const params = new URLSearchParams({ rel: "0", iv_load_policy: "3", playsinline: "1", hl: "pt-BR" });
  if (opts.autoplay) params.set("autoplay", "1");
  if (ref.kind === "playlist") {
    params.set("list", ref.id);
    return `${YOUTUBE_EMBED_ORIGIN}/embed/videoseries?${params.toString()}`;
  }
  return `${YOUTUBE_EMBED_ORIGIN}/embed/${ref.id}?${params.toString()}`;
}

/** Abrir no site do YouTube (fora do Neuro App). */
export function youTubeWatchUrl(ref: YouTubeRef): string {
  return ref.kind === "playlist"
    ? `https://www.youtube.com/playlist?list=${encodeURIComponent(ref.id)}`
    : `https://www.youtube.com/watch?v=${encodeURIComponent(ref.id)}`;
}

/** Miniatura oficial do vídeo (playlists não têm miniatura sem a API). */
export function youTubeThumbnailUrl(ref: YouTubeRef): string | null {
  return ref.kind === "video" ? `https://i.ytimg.com/vi/${ref.id}/hqdefault.jpg` : null;
}
