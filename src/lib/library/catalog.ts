/** Tipos e rótulos da Biblioteca (compartilhados entre portal e painel). */

export type LibraryStatus = "draft" | "published" | "archived";
export type LibraryMediaKind = "video" | "music";
export type LibraryMediaSource = "youtube_video" | "youtube_playlist" | "audio_file";

export interface LibraryActivity {
  id: string;
  title: string;
  description: string;
  subject: string;
  teacher_name: string;
  due_date: string | null;
  status: LibraryStatus;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LibraryActivityFile {
  id: string;
  activity_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sort_order: number;
  created_at: string;
}

export interface LibraryMedia {
  id: string;
  kind: LibraryMediaKind;
  title: string;
  description: string;
  category: string;
  source: LibraryMediaSource;
  youtube_id: string | null;
  audio_path: string | null;
  audio_mime: string | null;
  cover_path: string | null;
  duration_seconds: number | null;
  sort_order: number;
  status: LibraryStatus;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export const ACTIVITY_COLUMNS =
  "id, title, description, subject, teacher_name, due_date, status, published_at, created_by, updated_by, created_at, updated_at";
export const ACTIVITY_FILE_COLUMNS = "id, activity_id, storage_path, file_name, mime_type, size_bytes, sort_order, created_at";
export const MEDIA_COLUMNS =
  "id, kind, title, description, category, source, youtube_id, audio_path, audio_mime, cover_path, duration_seconds, sort_order, status, published_at, created_by, updated_by, created_at, updated_at";

export const VIDEO_CATEGORIES = [
  { id: "desenhos", label: "Desenhos animados" },
  { id: "historias", label: "Histórias infantis" },
  { id: "aprendizado", label: "Aprendizado" },
  { id: "musicais", label: "Música e vídeos musicais" },
  { id: "educativos", label: "Conteúdos educativos" },
] as const;

export const MUSIC_CATEGORIES = [
  { id: "cantigas", label: "Cantigas e canções infantis" },
  { id: "educativas", label: "Canções educativas" },
  { id: "relaxar", label: "Para relaxar" },
  { id: "movimento", label: "Para dançar e se mexer" },
] as const;

export function categoriesFor(kind: LibraryMediaKind) {
  return kind === "video" ? VIDEO_CATEGORIES : MUSIC_CATEGORIES;
}

export function categoryLabel(kind: LibraryMediaKind, id: string): string {
  return categoriesFor(kind).find((c) => c.id === id)?.label ?? id;
}

export const STATUS_LABEL: Record<LibraryStatus, string> = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Arquivado",
};

export function formatDuration(seconds: number | null): string | null {
  if (!seconds) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

/** "3:45" ou "1:02:03" → segundos; vazio → null; inválido → undefined. */
export function parseDuration(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d{1,2}(:\d{2}){1,2}$/.test(t)) return undefined;
  const parts = t.split(":").map(Number);
  const seconds = parts.reduce((acc, n) => acc * 60 + n, 0);
  if (parts.slice(1).some((n) => n > 59) || seconds < 1 || seconds > 86399) return undefined;
  return seconds;
}

/** Data (aaaa-mm-dd) no formato brasileiro, sem fuso. */
export function formatDateOnly(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
}
