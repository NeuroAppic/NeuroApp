import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftNotice, LibraryLayout } from "@/features/library/library-layout";
import { coverSrc } from "@/features/library/media-cover";
import { YouTubePlayer } from "@/features/library/youtube-player";
import { categoryLabel, formatDuration, MEDIA_COLUMNS, type LibraryMedia } from "@/lib/library/catalog";
import { isValidPlaylistId, isValidVideoId } from "@/lib/library/youtube";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Vídeo · Biblioteca" };
export const dynamic = "force-dynamic";

export default async function VideoPage({ params }: PageProps<"/biblioteca/videos/[id]">) {
  const { id } = await params;
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getServerSupabase();
  const { data } = await supabase.from("library_media").select(MEDIA_COLUMNS).eq("id", id).eq("kind", "video").maybeSingle();
  if (!data) notFound();
  const video = data as LibraryMedia;
  const youtubeId = video.youtube_id ?? "";
  // Defesa extra: o banco já valida o formato, mas o player só recebe identificadores conferidos.
  const valid = video.source === "youtube_playlist" ? isValidPlaylistId(youtubeId) : isValidVideoId(youtubeId);
  if (!valid) notFound();

  return (
    <LibraryLayout section="videos" title={video.title}>
      <DraftNotice status={video.status} />
      <YouTubePlayer
        youtube={{ kind: video.source === "youtube_playlist" ? "playlist" : "video", id: youtubeId }}
        title={video.title}
        poster={coverSrc(video)}
      />
      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-primary-soft px-3 py-1 font-semibold">{categoryLabel("video", video.category)}</span>
        {formatDuration(video.duration_seconds) && (
          <span className="rounded-full bg-surface-muted px-3 py-1 font-semibold">
            Duração: {formatDuration(video.duration_seconds)}
          </span>
        )}
      </div>
      {video.description && <p className="mt-4 max-w-3xl leading-relaxed whitespace-pre-line">{video.description}</p>}
    </LibraryLayout>
  );
}
