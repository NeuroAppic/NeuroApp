import { Music, Tv } from "lucide-react";
import type { LibraryMedia } from "@/lib/library/catalog";
import { youTubeThumbnailUrl } from "@/lib/library/youtube";
import { cn } from "@/lib/utils";

/** Endereço da capa: a enviada pela equipe ou a miniatura oficial do vídeo. */
export function coverSrc(item: Pick<LibraryMedia, "id" | "cover_path" | "source" | "youtube_id">): string | null {
  if (item.cover_path) return `/api/library/media/${item.id}/cover`;
  if (item.source === "youtube_video" && item.youtube_id) return youTubeThumbnailUrl({ kind: "video", id: item.youtube_id });
  return null;
}

export function MediaCover({
  item,
  className,
}: {
  item: Pick<LibraryMedia, "id" | "kind" | "title" | "cover_path" | "source" | "youtube_id">;
  className?: string;
}) {
  const src = coverSrc(item);
  const Icon = item.kind === "music" ? Music : Tv;
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-surface-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL assinada do Storage ou miniatura oficial do YouTube
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-accent" aria-hidden>
          <Icon className="size-10" />
        </div>
      )}
    </div>
  );
}
