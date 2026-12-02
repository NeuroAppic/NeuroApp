"use client";

import { ExternalLink, Play } from "lucide-react";
import { useState } from "react";
import { youTubeEmbedUrl, youTubeWatchUrl, type YouTubeRef } from "@/lib/library/youtube";
import { cn } from "@/lib/utils";

/**
 * Player oficial do YouTube (youtube-nocookie.com). Nada carrega nem toca
 * sozinho: o player só é criado quando a pessoa toca em "Assistir".
 * O endereço é montado a partir do identificador validado, nunca de texto livre.
 */
export function YouTubePlayer({
  youtube,
  title,
  poster,
  className,
}: {
  youtube: YouTubeRef;
  title: string;
  poster?: string | null;
  className?: string;
}) {
  const [started, setStarted] = useState(false);

  return (
    <div className={className}>
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-surface-muted">
        {started ? (
          <iframe
            src={youTubeEmbedUrl(youtube, { autoplay: true })}
            title={`Vídeo: ${title}`}
            className="absolute inset-0 size-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="group absolute inset-0 flex size-full items-center justify-center"
          >
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element -- capa já validada (Storage ou miniatura oficial)
              <img src={poster} alt="" className="absolute inset-0 size-full object-cover" />
            )}
            <span
              className={cn(
                "relative inline-flex min-h-14 items-center gap-2 rounded-full bg-primary px-6 text-lg font-semibold text-primary-foreground shadow-soft",
                "group-hover:bg-primary-hover",
              )}
            >
              <Play className="size-6" aria-hidden />
              Assistir<span className="sr-only">: {title}</span>
            </span>
          </button>
        )}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground-muted">
        <span>Ao final, o YouTube pode sugerir outros vídeos do mesmo canal.</span>
        <a
          href={youTubeWatchUrl(youtube)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent underline underline-offset-4"
        >
          Abrir no YouTube
          <ExternalLink className="size-4" aria-hidden />
          <span className="sr-only">(em outra aba)</span>
        </a>
      </p>
    </div>
  );
}
