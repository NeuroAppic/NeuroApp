import type { Metadata } from "next";
import { Notice } from "@/components/ui/notice";
import { CategoryFilter, EmptyLibrary, LibraryLayout } from "@/features/library/library-layout";
import { coverSrc } from "@/features/library/media-cover";
import { MusicPlayer, type MusicTrack } from "@/features/library/music-player";
import { categoryLabel, formatDuration, MEDIA_COLUMNS, MUSIC_CATEGORIES, type LibraryMedia } from "@/lib/library/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Músicas · Biblioteca" };
export const dynamic = "force-dynamic";

export default async function MusicasPage({ searchParams }: PageProps<"/biblioteca/musicas">) {
  const { categoria } = await searchParams;
  const category = MUSIC_CATEGORIES.some((c) => c.id === categoria) ? (categoria as string) : null;

  if (!isSupabaseConfigured()) {
    return (
      <LibraryLayout section="musicas" title="Músicas">
        <Notice tone="sky">A Biblioteca não está disponível neste ambiente.</Notice>
      </LibraryLayout>
    );
  }

  const supabase = await getServerSupabase();
  let query = supabase
    .from("library_media")
    .select(MEDIA_COLUMNS)
    .eq("kind", "music")
    .eq("status", "published")
    .order("sort_order")
    .order("published_at", { ascending: false })
    .limit(200);
  if (category) query = query.eq("category", category);
  const { data } = await query;
  const tracks: MusicTrack[] = ((data ?? []) as LibraryMedia[])
    // Só entra o que pode tocar: arquivo enviado ou identificador do YouTube.
    .filter((m) => (m.source === "audio_file" ? Boolean(m.audio_path) : Boolean(m.youtube_id)))
    .map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      categoryLabel: categoryLabel("music", m.category),
      source: m.source,
      youtubeId: m.youtube_id,
      cover: coverSrc(m),
      duration: formatDuration(m.duration_seconds),
    }));

  return (
    <LibraryLayout
      section="musicas"
      title="Músicas"
      description="Cantigas, canções educativas e músicas tranquilas. Nada toca sozinho: escolha uma música para começar."
    >
      <CategoryFilter basePath="/biblioteca/musicas" label="Filtrar por categoria" options={MUSIC_CATEGORIES} active={category} />
      {tracks.length === 0 ? (
        <EmptyLibrary>Ainda não há músicas publicadas{category ? " nesta categoria" : ""}.</EmptyLibrary>
      ) : (
        <MusicPlayer tracks={tracks} />
      )}
    </LibraryLayout>
  );
}
