"use client";

import { ArrowLeft, Eye, ImageUp, Music4 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { YouTubePlayer } from "@/features/library/youtube-player";
import {
  categoriesFor,
  formatDuration,
  MEDIA_COLUMNS,
  parseDuration,
  type LibraryMedia,
  type LibraryMediaKind,
  type LibraryStatus,
} from "@/lib/library/catalog";
import { UPLOAD_RULES } from "@/lib/library/files";
import { parseYouTubeUrl, youTubeThumbnailUrl, youTubeWatchUrl } from "@/lib/library/youtube";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { ConfirmDelete, deleteLibrary, FormField, libraryErrorMessage, StatusBadge, uploadLibraryFile } from "./shared";

type Source = "youtube" | "audio_file";

/** Cadastro e edição de vídeo ou música, com prévia antes de publicar. */
export function MediaEditor({ kind, id }: { kind: LibraryMediaKind; id: string | null }) {
  const router = useRouter();
  const isMusic = kind === "music";
  const tab = isMusic ? "musicas" : "videos";
  const noun = isMusic ? "música" : "vídeo";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(categoriesFor(kind)[0].id);
  const [source, setSource] = useState<Source>("youtube");
  const [link, setLink] = useState("");
  const [duration, setDuration] = useState("");
  const [status, setStatus] = useState<LibraryStatus>("draft");
  const [item, setItem] = useState<LibraryMedia | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "primary" | "danger"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [loading, setLoading] = useState(id !== null);
  const [audioVersion, setAudioVersion] = useState(0);
  const coverInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);

  async function reload(targetId: string) {
    const { data } = await getBrowserSupabase().from("library_media").select(MEDIA_COLUMNS).eq("id", targetId).maybeSingle();
    if (!data) {
      setMessage({ tone: "danger", text: `${isMusic ? "Música" : "Vídeo"} não encontrado(a).` });
      return;
    }
    const m = data as LibraryMedia;
    setItem(m);
    setTitle(m.title);
    setDescription(m.description);
    setCategory(m.category);
    setSource(m.source === "audio_file" ? "audio_file" : "youtube");
    setLink(
      m.youtube_id ? youTubeWatchUrl({ kind: m.source === "youtube_playlist" ? "playlist" : "video", id: m.youtube_id }) : "",
    );
    setDuration(formatDuration(m.duration_seconds) ?? "");
    setStatus(m.status);
  }

  useEffect(() => {
    if (!id) return;
    void (async () => {
      await reload(id);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- carrega uma vez por item
  }, [id]);

  const parsedLink = source === "youtube" && link.trim() ? parseYouTubeUrl(link) : null;
  const linkError = source === "youtube" && link.trim() && !parsedLink ? "Link do YouTube inválido. Cole o endereço de um vídeo ou playlist." : undefined;

  async function save(nextStatus: LibraryStatus) {
    const found: Record<string, string> = {};
    if (title.trim().length < 2 || title.trim().length > 160) found.title = "Use de 2 a 160 caracteres.";
    if (description.length > 2000) found.description = "Use até 2.000 caracteres.";
    if (source === "youtube" && !parsedLink) found.link = "Cole um link válido de vídeo ou playlist do YouTube.";
    const seconds = parseDuration(duration);
    if (seconds === undefined) found.duration = "Use o formato minutos:segundos, ex.: 3:45.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage({ tone: "danger", text: "Revise os campos destacados." });
      return;
    }
    setBusy(true);
    const payload = {
      kind,
      title: title.trim(),
      description: description.trim(),
      category,
      source: source === "audio_file" ? "audio_file" : parsedLink!.kind === "playlist" ? "youtube_playlist" : "youtube_video",
      youtube_id: source === "audio_file" ? null : parsedLink!.id,
      duration_seconds: seconds ?? null,
      status: nextStatus,
    };
    const supabase = getBrowserSupabase();
    const result = id
      ? await supabase.from("library_media").update(payload).eq("id", id).select("id").single()
      : await supabase.from("library_media").insert(payload).select("id").single();
    setBusy(false);
    if (result.error) {
      setMessage({ tone: "danger", text: libraryErrorMessage(result.error.message) });
      return;
    }
    setStatus(nextStatus);
    const newId = result.data.id as string;
    setMessage({
      tone: "primary",
      text:
        nextStatus === "published"
          ? `${isMusic ? "Música publicada" : "Vídeo publicado"}. Já aparece na Biblioteca.`
          : id
            ? "Alterações salvas."
            : source === "audio_file"
              ? "Rascunho salvo. Agora envie o arquivo de áudio."
              : "Rascunho salvo.",
    });
    if (id) await reload(id);
    else router.replace(`/dashboard/biblioteca/${tab}/${newId}`);
  }

  async function upload(target: "media-cover" | "media-audio", files: FileList | null) {
    const file = files?.[0];
    if (!id || !file) return;
    setUploading(target === "media-cover" ? "Enviando a capa…" : "Enviando o áudio…");
    const result = await uploadLibraryFile(target, id, file);
    setUploading(null);
    setMessage(result.ok ? { tone: "primary", text: target === "media-cover" ? "Capa atualizada." : "Áudio enviado. Teste abaixo antes de publicar." } : { tone: "danger", text: result.message });
    if (result.ok) {
      await reload(id);
      setAudioVersion((v) => v + 1);
    }
  }

  async function removeCover() {
    if (!id) return;
    const error = await deleteLibrary("cover", id);
    setMessage(error ? { tone: "danger", text: error } : { tone: "primary", text: "Capa removida." });
    await reload(id);
  }

  if (loading) return <p role="status">Carregando…</p>;

  const youtubePoster = parsedLink ? youTubeThumbnailUrl(parsedLink) : null;
  const coverUrl = item?.cover_path ? `/api/library/media/${item.id}/cover?v=${encodeURIComponent(item.cover_path)}` : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/dashboard/biblioteca?aba=${tab}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent">
        <ArrowLeft className="size-4" aria-hidden /> Voltar para a lista
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{id ? `Editar ${noun}` : isMusic ? "Nova música" : "Novo vídeo"}</h1>
        {id && <StatusBadge status={status} />}
      </div>

      {message && (
        <Notice tone={message.tone} className="mt-4" role={message.tone === "danger" ? "alert" : "status"}>
          {message.text}
        </Notice>
      )}

      <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()} noValidate>
        <FormField id="midia-titulo" label={isMusic ? "Nome da música" : "Nome do vídeo"} error={errors.title}>
          <Input id="midia-titulo" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} aria-invalid={!!errors.title} />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="midia-categoria" label="Categoria">
            <Select id="midia-categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categoriesFor(kind).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id="midia-duracao" label="Duração (opcional)" hint="Ex.: 3:45" error={errors.duration}>
            <Input id="midia-duracao" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="3:45" aria-invalid={!!errors.duration} />
          </FormField>
        </div>
        <FormField id="midia-descricao" label="Descrição" hint="Texto simples, curto." error={errors.description}>
          <Textarea id="midia-descricao" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
        </FormField>

        {isMusic && (
          <fieldset>
            <legend className="font-semibold">De onde vem a música</legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {(
                [
                  ["youtube", "Vídeo do YouTube"],
                  ["audio_file", "Arquivo de áudio próprio"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="fonte"
                    value={value}
                    checked={source === value}
                    onChange={() => setSource(value)}
                    disabled={Boolean(item?.audio_path) && value === "youtube"}
                    className="size-5 accent-[var(--accent)]"
                  />
                  {label}
                </label>
              ))}
            </div>
            {item?.audio_path && <p className="text-sm text-foreground-muted">Para trocar por um vídeo do YouTube, crie um novo item.</p>}
          </fieldset>
        )}

        {source === "youtube" && (
          <FormField
            id="midia-link"
            label="Link do YouTube"
            hint="Cole o endereço do vídeo ou da playlist (youtube.com ou youtu.be). Não cole código HTML."
            error={errors.link ?? linkError}
          >
            <Input
              id="midia-link"
              type="url"
              inputMode="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              aria-invalid={Boolean(errors.link ?? linkError)}
            />
          </FormField>
        )}

        {parsedLink && (
          <section aria-labelledby="previa" className="rounded-2xl border border-border bg-surface-muted/50 p-4">
            <h2 id="previa" className="font-semibold">
              Prévia ({parsedLink.kind === "playlist" ? "playlist" : "vídeo"})
            </h2>
            <YouTubePlayer key={parsedLink.id} youtube={parsedLink} title={title || "Prévia"} poster={coverUrl ?? youtubePoster} className="mt-3" />
          </section>
        )}

        <div className="flex flex-wrap gap-2 border-t border-border pt-5">
          {status !== "published" ? (
            <>
              <Button variant="secondary" disabled={busy} onClick={() => save("draft")}>
                Salvar como rascunho
              </Button>
              <Button disabled={busy} onClick={() => save("published")}>
                Publicar
              </Button>
            </>
          ) : (
            <>
              <Button disabled={busy} onClick={() => save("published")}>
                Salvar alterações
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => save("draft")}>
                Despublicar
              </Button>
            </>
          )}
          {id && (
            <Link href={isMusic ? "/biblioteca/musicas" : `/biblioteca/videos/${id}`} target="_blank" className={buttonVariants({ variant: "ghost" })}>
              <Eye aria-hidden /> Ver na Biblioteca<span className="sr-only"> (abre em outra aba)</span>
            </Link>
          )}
        </div>
      </form>

      {id && isMusic && source === "audio_file" && (
        <section aria-labelledby="audio" className="mt-10">
          <h2 id="audio" className="text-xl font-semibold">
            Arquivo de áudio
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            MP3, M4A, WAV ou OGG, até 30 MB. Envie apenas músicas que a equipe tem autorização para disponibilizar.
          </p>
          <input
            ref={audioInput}
            type="file"
            accept={UPLOAD_RULES["media-audio"].accept}
            className="sr-only"
            onChange={(e) => {
              void upload("media-audio", e.target.files);
              e.target.value = "";
            }}
          />
          <Button className="mt-3" variant="secondary" disabled={uploading !== null} onClick={() => audioInput.current?.click()}>
            <Music4 aria-hidden /> {item?.audio_path ? "Substituir áudio" : "Enviar áudio"}
          </Button>
          {item?.audio_path ? (
            <div className="mt-4">
              <p className="text-sm font-semibold">Testar a reprodução</p>
              {/* Só toca com um toque; sem botão de download. */}
              <audio
                key={audioVersion}
                controls
                controlsList="nodownload"
                preload="none"
                src={`/api/library/media/${id}/audio`}
                className="mt-2 w-full"
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-foreground-muted">Nenhum áudio enviado ainda. A música só pode ser publicada depois do envio.</p>
          )}
        </section>
      )}

      {id && (
        <section aria-labelledby="capa" className="mt-10">
          <h2 id="capa" className="text-xl font-semibold">
            Imagem de capa (opcional)
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            JPG, PNG ou WEBP, até 5 MB.{!isMusic && " Sem capa, usamos a miniatura oficial do vídeo."}
          </p>
          {coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- prévia por URL assinada temporária
            <img src={coverUrl} alt="Capa atual" className="mt-3 aspect-video w-full max-w-sm rounded-xl border border-border object-cover" />
          )}
          <input
            ref={coverInput}
            type="file"
            accept={UPLOAD_RULES["media-cover"].accept}
            className="sr-only"
            onChange={(e) => {
              void upload("media-cover", e.target.files);
              e.target.value = "";
            }}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" disabled={uploading !== null} onClick={() => coverInput.current?.click()}>
              <ImageUp aria-hidden /> {coverUrl ? "Substituir capa" : "Enviar capa"}
            </Button>
            {coverUrl && (
              <ConfirmDelete label="Remover capa" title="Remover a capa?" description="A imagem será apagada definitivamente." onConfirm={removeCover} />
            )}
          </div>
        </section>
      )}

      {uploading && (
        <p role="status" className="mt-3 text-sm text-foreground-muted">
          {uploading}
        </p>
      )}
    </div>
  );
}
