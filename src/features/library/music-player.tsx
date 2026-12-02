"use client";

import { ExternalLink, Music, Pause, Play, SkipBack, SkipForward, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { youTubeEmbedUrl, youTubeWatchUrl } from "@/lib/library/youtube";
import { cn } from "@/lib/utils";

export interface MusicTrack {
  id: string;
  title: string;
  description: string;
  categoryLabel: string;
  source: "youtube_video" | "youtube_playlist" | "audio_file";
  youtubeId: string | null;
  cover: string | null;
  duration: string | null;
}

/**
 * Player de músicas infantis da Biblioteca — independente do player de sons
 * relaxantes. Nada toca sozinho: só depois de um toque em uma música ou no
 * botão de tocar. Ao terminar, para (não passa para a próxima sozinho).
 * Arquivos próprios tocam no player do Neuro App (sem botão de download);
 * músicas do YouTube tocam no player oficial incorporado.
 */
export function MusicPlayer({ tracks }: { tracks: MusicTrack[] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [error, setError] = useState<string | null>(null);
  const track = current === null ? null : tracks[current];
  const isFile = track?.source === "audio_file";

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  async function playFile() {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      setError(null);
      await audio.play();
    } catch {
      setError("Não foi possível tocar esta música agora. Tente de novo.");
      setPlaying(false);
    }
  }

  function select(index: number) {
    const next = tracks[index];
    if (!next) return;
    const audio = audioRef.current;
    setCurrent(index);
    setError(null);
    if (next.source === "audio_file" && audio) {
      audio.src = `/api/library/media/${next.id}/audio`;
      audio.volume = volume;
      void playFile();
    } else {
      // Música do YouTube: o player oficial assume (o arquivo local para).
      audio?.pause();
      setPlaying(false);
    }
  }

  function toggle() {
    if (current === null) {
      select(0);
      return;
    }
    const audio = audioRef.current;
    if (!audio || !isFile) return;
    if (audio.paused) void playFile();
    else audio.pause();
  }

  const step = (delta: number) => {
    if (tracks.length === 0) return;
    const base = current ?? (delta > 0 ? -1 : 0);
    select((base + delta + tracks.length) % tracks.length);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-label="Tocando agora" className="order-1 lg:order-2">
        <div className="sticky top-20 rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <div className="flex items-center gap-3">
            <Cover src={track?.cover ?? null} className="size-16" />
            <div className="min-w-0" aria-live="polite">
              <p className="text-sm text-foreground-muted">{track ? (playing ? "Tocando agora" : "Selecionada") : "Escolha uma música"}</p>
              <p className="truncate font-semibold">{track?.title ?? "Nada tocando"}</p>
              {track && <p className="truncate text-sm text-foreground-muted">{track.categoryLabel}</p>}
            </div>
          </div>

          {track && !isFile && track.youtubeId && (
            <div className="mt-4">
              <div className="relative aspect-video overflow-hidden rounded-xl border border-border">
                <iframe
                  key={track.id}
                  src={youTubeEmbedUrl(
                    { kind: track.source === "youtube_playlist" ? "playlist" : "video", id: track.youtubeId },
                    { autoplay: true },
                  )}
                  title={`Música: ${track.title}`}
                  className="absolute inset-0 size-full"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <p className="mt-2 text-sm text-foreground-muted">
                Pause e ajuste o volume nos controles do vídeo.{" "}
                <a
                  href={youTubeWatchUrl({ kind: track.source === "youtube_playlist" ? "playlist" : "video", id: track.youtubeId })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent underline"
                >
                  Abrir no YouTube <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">(em outra aba)</span>
                </a>
              </p>
            </div>
          )}

          <audio
            ref={audioRef}
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => {
              if (isFile) setError("Não foi possível carregar esta música.");
            }}
          />

          <div className="mt-4 flex items-center justify-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => step(-1)} aria-label="Música anterior" disabled={tracks.length < 2}>
              <SkipBack aria-hidden />
            </Button>
            <Button
              size="icon"
              className="size-14 rounded-full"
              onClick={toggle}
              disabled={tracks.length === 0 || (track !== null && !isFile)}
              aria-label={playing ? "Pausar" : "Tocar"}
            >
              {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => step(1)} aria-label="Próxima música" disabled={tracks.length < 2}>
              <SkipForward aria-hidden />
            </Button>
          </div>

          <label className="mt-3 flex items-center gap-3 text-sm font-semibold">
            <Volume2 className="size-5 shrink-0 text-foreground-muted" aria-hidden />
            <span className="sr-only">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
              aria-valuetext={`${Math.round(volume * 100)}%`}
              disabled={track !== null && !isFile}
            />
          </label>
          {error && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {error}
            </p>
          )}
        </div>
      </section>

      <ol aria-label="Músicas" className="order-2 space-y-2 lg:order-1">
        {tracks.map((t, i) => {
          const active = i === current;
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => select(i)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-left transition-colors hover:bg-surface-muted",
                  "aria-[current=true]:border-accent aria-[current=true]:bg-primary-soft",
                )}
              >
                <Cover src={t.cover} className="size-14" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t.title}</span>
                  <span className="block text-sm text-foreground-muted">
                    {t.categoryLabel}
                    {t.duration ? ` · ${t.duration}` : ""}
                    {t.source !== "audio_file" ? " · YouTube" : ""}
                  </span>
                  {t.description && <span className="mt-0.5 line-clamp-2 block text-sm text-foreground-muted">{t.description}</span>}
                </span>
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                  {active && playing ? <Pause className="size-5" /> : <Play className="size-5" />}
                </span>
                <span className="sr-only">{active && playing ? "Tocando" : "Tocar"}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Cover({ src, className }: { src: string | null; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted text-accent", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- capa por URL assinada temporária
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <Music className="size-6" aria-hidden />
      )}
    </span>
  );
}
