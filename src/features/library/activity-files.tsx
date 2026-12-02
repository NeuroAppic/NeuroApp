"use client";

import { Download, Eye, EyeOff, FileText, Image as ImageIcon, Presentation } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LibraryActivityFile } from "@/lib/library/catalog";
import { formatBytes } from "@/lib/library/files";

const KIND_LABEL: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.ms-powerpoint": "PowerPoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint",
  "image/jpeg": "Imagem",
  "image/png": "Imagem",
};

function FileIcon({ mime }: { mime: string }) {
  if (mime.startsWith("image/")) return <ImageIcon className="size-5" aria-hidden />;
  if (mime.includes("powerpoint") || mime.includes("presentation")) return <Presentation className="size-5" aria-hidden />;
  return <FileText className="size-5" aria-hidden />;
}

/**
 * Anexos de uma atividade. PDFs e imagens abrem dentro da página (quando o
 * navegador permite); todos podem ser baixados. Os endereços passam pelo
 * servidor, que gera um link temporário só para conteúdo publicado.
 */
export function ActivityFiles({ files }: { files: Pick<LibraryActivityFile, "id" | "file_name" | "mime_type" | "size_bytes">[] }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ul className="space-y-3">
      {files.map((f) => {
        const viewable = f.mime_type === "application/pdf" || f.mime_type.startsWith("image/");
        const isOpen = open === f.id;
        const href = `/api/library/files/${f.id}`;
        return (
          <li key={f.id} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-accent">
                <FileIcon mime={f.mime_type} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{f.file_name}</p>
                <p className="text-sm text-foreground-muted">
                  {KIND_LABEL[f.mime_type] ?? "Arquivo"} · {formatBytes(f.size_bytes)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {viewable && (
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-expanded={isOpen}
                    aria-controls={`visualizar-${f.id}`}
                    onClick={() => setOpen(isOpen ? null : f.id)}
                  >
                    {isOpen ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    {isOpen ? "Fechar" : "Ver aqui"}
                  </Button>
                )}
                <a
                  href={`${href}?download=1`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <Download className="size-4" aria-hidden />
                  Baixar<span className="sr-only"> {f.file_name}</span>
                </a>
              </div>
            </div>
            {isOpen && (
              <div id={`visualizar-${f.id}`} className="mt-4">
                {f.mime_type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element -- URL assinada e temporária do Storage
                  <img src={href} alt={`Imagem anexada: ${f.file_name}`} className="mx-auto max-h-[70vh] rounded-xl border border-border" />
                ) : (
                  <>
                    <iframe
                      src={href}
                      title={`Documento: ${f.file_name}`}
                      className="h-[70vh] w-full rounded-xl border border-border bg-surface"
                    />
                    <p className="mt-2 text-sm text-foreground-muted">
                      O documento não apareceu?{" "}
                      <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">
                        Abrir em outra aba
                      </a>
                      .
                    </p>
                  </>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
