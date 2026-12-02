"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldError, Label } from "@/components/ui/field";
import { STATUS_LABEL, type LibraryStatus } from "@/lib/library/catalog";
import { checkFileMeta, UPLOAD_RULES, type LibraryUploadTarget } from "@/lib/library/files";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function StatusBadge({ status }: { status: LibraryStatus }) {
  const tone = status === "published" ? "primary" : status === "draft" ? "sky" : "neutral";
  return <Badge tone={tone}>{STATUS_LABEL[status]}</Badge>;
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {hint && <p className="text-sm text-foreground-muted">{hint}</p>}
      <div className="mt-1">{children}</div>
      <FieldError message={error} />
    </div>
  );
}

/** Confirmação antes de qualquer exclusão definitiva. */
export function ConfirmDelete({
  label,
  title,
  description,
  onConfirm,
  size = "sm",
}: {
  label: string;
  title: string;
  description: string;
  onConfirm: () => Promise<void> | void;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="danger" size={size}>
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Excluindo…" : "Excluir definitivamente"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Envia um arquivo da Biblioteca: confere no navegador, grava direto no bucket
 * privado e pede ao servidor para validar o conteúdo e registrar.
 */
export async function uploadLibraryFile(
  target: LibraryUploadTarget,
  parentId: string,
  file: File,
): Promise<{ ok: true; data: unknown } | { ok: false; message: string }> {
  const check = checkFileMeta(target, file);
  if (!check.ok) return check;
  const rules = UPLOAD_RULES[target];
  const path = `${parentId}/${crypto.randomUUID()}.${check.type.ext}`;
  const { error } = await getBrowserSupabase()
    .storage.from(rules.bucket)
    .upload(path, file, { contentType: check.type.mime, upsert: false });
  if (error) return { ok: false, message: "Não foi possível enviar o arquivo. Verifique o tipo e o tamanho." };
  const response = await fetch("/api/dashboard/library/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, parentId, path, fileName: file.name }),
  });
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!response.ok) return { ok: false, message: body?.error?.message ?? "O arquivo foi recusado." };
  return { ok: true, data: body };
}

export async function deleteLibrary(type: "activities" | "media" | "files" | "cover", id: string): Promise<string | null> {
  const response = await fetch(`/api/dashboard/library/${type}/${id}`, { method: "DELETE" });
  if (response.ok) return null;
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  return body?.error?.message ?? "Não foi possível excluir.";
}

/** Mensagens amigáveis para erros do banco (restrições da Biblioteca). */
export function libraryErrorMessage(message: string | undefined): string {
  const m = message ?? "";
  if (m.includes("library_media_audio_ready")) return "Envie o arquivo de áudio antes de publicar.";
  if (m.includes("library_media_youtube")) return "Link do YouTube inválido.";
  if (m.includes("row-level security") || m.includes("permission denied")) return "Você não tem permissão para esta ação.";
  if (m.includes("check constraint")) return "Revise os campos: algum valor está fora do permitido.";
  return "Não foi possível salvar. Tente de novo.";
}
