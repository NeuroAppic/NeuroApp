"use client";

import { ArrowLeft, Eye, FileUp, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import {
  ACTIVITY_COLUMNS,
  ACTIVITY_FILE_COLUMNS,
  type LibraryActivity,
  type LibraryActivityFile,
  type LibraryStatus,
} from "@/lib/library/catalog";
import { formatBytes, UPLOAD_RULES } from "@/lib/library/files";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { ConfirmDelete, deleteLibrary, FormField, libraryErrorMessage, StatusBadge, uploadLibraryFile } from "./shared";

type Form = { title: string; description: string; subject: string; teacher_name: string; due_date: string };
const EMPTY: Form = { title: "", description: "", subject: "", teacher_name: "", due_date: "" };

function validate(form: Form): Partial<Record<keyof Form, string>> {
  const errors: Partial<Record<keyof Form, string>> = {};
  if (form.title.trim().length < 2 || form.title.trim().length > 160) errors.title = "Use de 2 a 160 caracteres.";
  if (form.subject.trim().length < 2 || form.subject.trim().length > 60) errors.subject = "Informe a matéria (2 a 60 caracteres).";
  if (form.teacher_name.trim().length < 2 || form.teacher_name.trim().length > 120) errors.teacher_name = "Informe o nome do professor.";
  if (form.description.length > 5000) errors.description = "Use até 5.000 caracteres.";
  return errors;
}

/** Cadastro e edição de atividade, com anexos. */
export function ActivityEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(EMPTY);
  const [status, setStatus] = useState<LibraryStatus>("draft");
  const [files, setFiles] = useState<LibraryActivityFile[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [message, setMessage] = useState<{ tone: "primary" | "danger"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(id !== null);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadFiles = useCallback(async () => {
    if (!id) return;
    const { data } = await getBrowserSupabase()
      .from("library_activity_files")
      .select(ACTIVITY_FILE_COLUMNS)
      .eq("activity_id", id)
      .order("sort_order");
    setFiles((data ?? []) as LibraryActivityFile[]);
  }, [id]);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    void supabase
      .from("library_activities")
      .select("subject")
      .then(({ data }) => setSubjects([...new Set((data ?? []).map((r) => r.subject as string))].sort()));
    if (!id) return;
    void (async () => {
      const { data } = await supabase.from("library_activities").select(ACTIVITY_COLUMNS).eq("id", id).maybeSingle();
      if (data) {
        const a = data as LibraryActivity;
        setForm({ title: a.title, description: a.description, subject: a.subject, teacher_name: a.teacher_name, due_date: a.due_date ?? "" });
        setStatus(a.status);
      } else {
        setMessage({ tone: "danger", text: "Atividade não encontrada." });
      }
      await loadFiles();
      setLoading(false);
    })();
  }, [id, loadFiles]);

  async function save(nextStatus: LibraryStatus) {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage({ tone: "danger", text: "Revise os campos destacados." });
      return;
    }
    setBusy(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject.trim(),
      teacher_name: form.teacher_name.trim(),
      due_date: form.due_date || null,
      status: nextStatus,
    };
    const supabase = getBrowserSupabase();
    const result = id
      ? await supabase.from("library_activities").update(payload).eq("id", id).select("id").single()
      : await supabase.from("library_activities").insert(payload).select("id").single();
    setBusy(false);
    if (result.error) {
      setMessage({ tone: "danger", text: libraryErrorMessage(result.error.message) });
      return;
    }
    setStatus(nextStatus);
    const text =
      nextStatus === "published"
        ? "Atividade publicada. Já aparece na Biblioteca."
        : id
          ? "Alterações salvas."
          : "Rascunho salvo. Agora você pode anexar arquivos.";
    setMessage({ tone: "primary", text });
    if (!id) router.replace(`/dashboard/biblioteca/atividades/${result.data.id as string}`);
  }

  async function upload(list: FileList | null, replacing?: LibraryActivityFile) {
    if (!id || !list || list.length === 0) return;
    const chosen = replacing ? [list[0]!] : [...list];
    const failures: string[] = [];
    for (const [i, file] of chosen.entries()) {
      setUploading(`Enviando ${i + 1} de ${chosen.length}: ${file.name}`);
      const result = await uploadLibraryFile("activity-file", id, file);
      if (!result.ok) failures.push(`${file.name}: ${result.message}`);
    }
    if (replacing && failures.length === 0) await deleteLibrary("files", replacing.id);
    setUploading(null);
    await loadFiles();
    setMessage(
      failures.length > 0
        ? { tone: "danger", text: failures.join(" ") }
        : { tone: "primary", text: replacing ? "Arquivo substituído." : "Arquivos anexados." },
    );
  }

  async function removeFile(file: LibraryActivityFile) {
    const error = await deleteLibrary("files", file.id);
    setMessage(error ? { tone: "danger", text: error } : { tone: "primary", text: "Arquivo removido." });
    await loadFiles();
  }

  const set = (key: keyof Form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  if (loading) return <p role="status">Carregando…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/biblioteca?aba=atividades" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent">
        <ArrowLeft className="size-4" aria-hidden /> Voltar para a lista
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{id ? "Editar atividade" : "Nova atividade"}</h1>
        {id && <StatusBadge status={status} />}
      </div>

      {message && (
        <Notice tone={message.tone} className="mt-4" role={message.tone === "danger" ? "alert" : "status"}>
          {message.text}
        </Notice>
      )}

      <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()} noValidate>
        <FormField id="atividade-titulo" label="Título" error={errors.title}>
          <Input id="atividade-titulo" value={form.title} onChange={set("title")} maxLength={160} aria-invalid={!!errors.title} />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="atividade-materia" label="Matéria ou categoria" hint="Ex.: Matemática, Português" error={errors.subject}>
            <Input id="atividade-materia" list="materias" value={form.subject} onChange={set("subject")} maxLength={60} aria-invalid={!!errors.subject} />
            <datalist id="materias">
              {subjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </FormField>
          <FormField id="atividade-professor" label="Professor(a) responsável" error={errors.teacher_name}>
            <Input id="atividade-professor" value={form.teacher_name} onChange={set("teacher_name")} maxLength={120} aria-invalid={!!errors.teacher_name} />
          </FormField>
        </div>
        <FormField id="atividade-prazo" label="Prazo de entrega (opcional)">
          <Input id="atividade-prazo" type="date" value={form.due_date} onChange={set("due_date")} className="sm:max-w-xs" />
        </FormField>
        <FormField id="atividade-descricao" label="Descrição" hint="O que a criança deve fazer. Texto simples." error={errors.description}>
          <Textarea id="atividade-descricao" rows={6} value={form.description} onChange={set("description")} maxLength={5000} />
        </FormField>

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
            <Link href={`/biblioteca/atividades/${id}`} target="_blank" className={buttonVariants({ variant: "ghost" })}>
              <Eye aria-hidden /> Ver prévia<span className="sr-only"> (abre em outra aba)</span>
            </Link>
          )}
        </div>
      </form>

      <section aria-labelledby="anexos" className="mt-10">
        <h2 id="anexos" className="text-xl font-semibold">
          Arquivos anexados
        </h2>
        {!id ? (
          <p className="mt-2 text-foreground-muted">Salve a atividade como rascunho para anexar arquivos.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-foreground-muted">
              PDF, Word (DOC, DOCX), PowerPoint (PPT, PPTX) ou imagens (JPG, PNG). Até 20 MB cada.
            </p>
            <input
              ref={fileInput}
              type="file"
              multiple
              accept={UPLOAD_RULES["activity-file"].accept}
              className="sr-only"
              id="anexar-arquivos"
              onChange={(e) => {
                void upload(e.target.files);
                e.target.value = "";
              }}
            />
            <Button className="mt-3" variant="secondary" disabled={uploading !== null} onClick={() => fileInput.current?.click()}>
              <FileUp aria-hidden /> Adicionar arquivos
            </Button>
            {uploading && (
              <p role="status" className="mt-2 text-sm text-foreground-muted">
                {uploading}
              </p>
            )}
            <ul className="mt-4 space-y-2" aria-label="Arquivos da atividade">
              {files.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold break-words">{f.file_name}</p>
                    <p className="text-sm text-foreground-muted">{formatBytes(f.size_bytes)}</p>
                  </div>
                  <a href={`/api/library/files/${f.id}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    Abrir<span className="sr-only"> {f.file_name}</span>
                  </a>
                  <label className={buttonVariants({ variant: "secondary", size: "sm" }) + " cursor-pointer"}>
                    <RefreshCw aria-hidden /> Substituir<span className="sr-only"> {f.file_name}</span>
                    <input
                      type="file"
                      accept={UPLOAD_RULES["activity-file"].accept}
                      className="sr-only"
                      onChange={(e) => {
                        void upload(e.target.files, f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <ConfirmDelete
                    label="Remover"
                    title={`Remover "${f.file_name}"?`}
                    description="O arquivo será apagado definitivamente."
                    onConfirm={() => removeFile(f)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
