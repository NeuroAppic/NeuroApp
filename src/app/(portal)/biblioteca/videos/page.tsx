import { Clock, ListVideo } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { CategoryFilter, EmptyLibrary, LibraryLayout, YouTubeKidsLink } from "@/features/library/library-layout";
import { MediaCover } from "@/features/library/media-cover";
import { categoryLabel, formatDuration, MEDIA_COLUMNS, VIDEO_CATEGORIES, type LibraryMedia } from "@/lib/library/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Desenhos e vídeos · Biblioteca" };
export const dynamic = "force-dynamic";

export default async function VideosPage({ searchParams }: PageProps<"/biblioteca/videos">) {
  const { categoria } = await searchParams;
  const category = VIDEO_CATEGORIES.some((c) => c.id === categoria) ? (categoria as string) : null;

  if (!isSupabaseConfigured()) {
    return (
      <LibraryLayout section="videos" title="Desenhos e vídeos">
        <Notice tone="sky">A Biblioteca não está disponível neste ambiente.</Notice>
      </LibraryLayout>
    );
  }

  const supabase = await getServerSupabase();
  let query = supabase
    .from("library_media")
    .select(MEDIA_COLUMNS)
    .eq("kind", "video")
    .eq("status", "published")
    .order("sort_order")
    .order("published_at", { ascending: false })
    .limit(200);
  if (category) query = query.eq("category", category);
  const { data } = await query;
  const videos = (data ?? []) as LibraryMedia[];

  return (
    <LibraryLayout
      section="videos"
      title="Desenhos e vídeos"
      description="Vídeos escolhidos e aprovados pela equipe. Nada começa sozinho: toque em Assistir quando quiser."
    >
      <CategoryFilter basePath="/biblioteca/videos" label="Filtrar por categoria" options={VIDEO_CATEGORIES} active={category} />

      {videos.length === 0 ? (
        <EmptyLibrary>Ainda não há vídeos publicados{category ? " nesta categoria" : ""}.</EmptyLibrary>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <li key={v.id}>
              <Link
                href={`/biblioteca/videos/${v.id}`}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-soft transition-colors hover:border-accent/50"
              >
                <MediaCover item={v} />
                <span className="flex flex-1 flex-col p-4">
                  <span className="text-sm font-semibold text-accent">{categoryLabel("video", v.category)}</span>
                  <span className="mt-1 text-lg leading-snug font-semibold">{v.title}</span>
                  {v.description && <span className="mt-1 line-clamp-2 text-foreground-muted">{v.description}</span>}
                  <span className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-sm text-foreground-muted">
                    {v.source === "youtube_playlist" && (
                      <span className="inline-flex items-center gap-1">
                        <ListVideo className="size-4" aria-hidden /> Playlist
                      </span>
                    )}
                    {formatDuration(v.duration_seconds) && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-4" aria-hidden />
                        <span className="sr-only">Duração:</span> {formatDuration(v.duration_seconds)}
                      </span>
                    )}
                    <span className="ml-auto font-semibold text-accent">Assistir</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 rounded-2xl border border-border bg-surface-muted/60 p-5">
        <p className="max-w-2xl text-foreground-muted">
          Procurando mais? O YouTube Kids é o aplicativo do YouTube para crianças, com controles para os responsáveis. Ele
          abre fora do Neuro App.
        </p>
        <YouTubeKidsLink className="mt-3" />
      </div>
    </LibraryLayout>
  );
}
