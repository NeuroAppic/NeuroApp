"use client";

import { Eye, Pencil, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import {
  ACTIVITY_COLUMNS,
  categoriesFor,
  categoryLabel,
  formatDateTime,
  MEDIA_COLUMNS,
  type LibraryActivity,
  type LibraryMedia,
  type LibraryStatus,
} from "@/lib/library/catalog";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ConfirmDelete, deleteLibrary, libraryErrorMessage, StatusBadge } from "./shared";

export type LibraryTab = "atividades" | "videos" | "musicas";

const TABS: { id: LibraryTab; label: string; newLabel: string }[] = [
  { id: "atividades", label: "Atividades", newLabel: "Nova atividade" },
  { id: "videos", label: "Vídeos", newLabel: "Novo vídeo" },
  { id: "musicas", label: "Músicas", newLabel: "Nova música" },
];

type Row = {
  id: string;
  title: string;
  category: string;
  status: LibraryStatus;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

/**
 * Gerenciamento da Biblioteca: listar, pesquisar, filtrar, publicar,
 * despublicar, arquivar e excluir. Cada ação passa pelo RLS do banco
 * (só administradores e o papel "Biblioteca") e fica na auditoria.
 */
export function LibraryManager({ tab }: { tab: LibraryTab }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<"" | LibraryStatus>("");
  const [message, setMessage] = useState<{ tone: "primary" | "danger"; text: string } | null>(null);
  const kind = tab === "videos" ? "video" : tab === "musicas" ? "music" : null;
  const editBase = `/dashboard/biblioteca/${tab}`;

  const load = useCallback(async () => {
    const supabase = getBrowserSupabase();
    const [{ data, error }, { data: staff }] = await Promise.all([
      kind
        ? supabase.from("library_media").select(MEDIA_COLUMNS).eq("kind", kind).order("updated_at", { ascending: false })
        : supabase.from("library_activities").select(ACTIVITY_COLUMNS).order("updated_at", { ascending: false }),
      supabase.from("staff_profiles").select("user_id, display_name"),
    ]);
    if (error) {
      setMessage({ tone: "danger", text: "Não foi possível carregar a Biblioteca." });
      setRows([]);
      return;
    }
    setNames(new Map((staff ?? []).map((s) => [s.user_id as string, s.display_name as string])));
    setRows(
      (data ?? []).map((r) => {
        const item = r as LibraryActivity | LibraryMedia;
        return {
          id: item.id,
          title: item.title,
          category: "subject" in item ? item.subject : categoryLabel(item.kind, item.category),
          status: item.status,
          created_at: item.created_at,
          updated_at: item.updated_at,
          created_by: item.created_by,
          updated_by: item.updated_by,
        };
      }),
    );
  }, [kind]);

  // A página recria este componente a cada aba (key), então o estado já começa limpo.
  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const categories = useMemo(() => {
    if (kind) return categoriesFor(kind).map((c) => c.label);
    return [...new Set((rows ?? []).map((r) => r.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [kind, rows]);

  const visible = (rows ?? []).filter((r) => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return (
      (!q || r.title.toLocaleLowerCase("pt-BR").includes(q) || r.category.toLocaleLowerCase("pt-BR").includes(q)) &&
      (!category || r.category === category) &&
      (!status || r.status === status)
    );
  });

  async function setRowStatus(row: Row, next: LibraryStatus, done: string) {
    const table = kind ? "library_media" : "library_activities";
    const { error } = await getBrowserSupabase().from(table).update({ status: next }).eq("id", row.id);
    setMessage(error ? { tone: "danger", text: libraryErrorMessage(error.message) } : { tone: "primary", text: done });
    if (!error) await load();
  }

  async function remove(row: Row) {
    const error = await deleteLibrary(kind ? "media" : "activities", row.id);
    setMessage(error ? { tone: "danger", text: error } : { tone: "primary", text: `"${row.title}" foi excluído.` });
    if (!error) await load();
  }

  const current = TABS.find((t) => t.id === tab)!;
  const publicHref = (id: string) =>
    tab === "atividades" ? `/biblioteca/atividades/${id}` : tab === "videos" ? `/biblioteca/videos/${id}` : `/biblioteca/musicas`;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Biblioteca</h1>
          <p className="text-foreground-muted">
            Tudo começa como rascunho. O público só vê o que você publicar.
          </p>
        </div>
        <Link href={`${editBase}/novo`} className={buttonVariants()}>
          <Plus aria-hidden /> {current.newLabel}
        </Link>
      </div>

      <nav aria-label="Áreas da Biblioteca" className="mt-6 overflow-x-auto">
        <ul className="flex gap-2">
          {TABS.map((t) => (
            <li key={t.id}>
              <Link
                href={`/dashboard/biblioteca?aba=${t.id}`}
                aria-current={t.id === tab ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold whitespace-nowrap hover:bg-surface-muted aria-[current=page]:border-accent aria-[current=page]:bg-primary-soft"
              >
                Gerenciar {t.label.toLocaleLowerCase("pt-BR")}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative block">
          <span className="sr-only">Pesquisar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-foreground-muted" aria-hidden />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar pelo título" className="pl-10" />
        </label>
        <label>
          <span className="sr-only">{kind ? "Categoria" : "Matéria"}</span>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{kind ? "Todas as categorias" : "Todas as matérias"}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <span className="sr-only">Situação</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value as "" | LibraryStatus)}>
            <option value="">Todas as situações</option>
            <option value="draft">Rascunhos</option>
            <option value="published">Publicados</option>
            <option value="archived">Arquivados</option>
          </Select>
        </label>
      </div>

      {message && (
        <Notice tone={message.tone} className="mt-4" role={message.tone === "danger" ? "alert" : "status"}>
          {message.text}
        </Notice>
      )}

      <div className="mt-5">
        {rows === null ? (
          <p role="status" className="text-foreground-muted">
            Carregando…
          </p>
        ) : visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-foreground-muted">
            {rows.length === 0 ? `Nada cadastrado ainda. Use "${current.newLabel}" para começar.` : "Nenhum item com esses filtros."}
          </p>
        ) : (
          <ul className="space-y-3" aria-label={`Lista de ${current.label.toLocaleLowerCase("pt-BR")}`}>
            {visible.map((row) => (
              <li key={row.id} data-library-id={row.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{row.title}</h2>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-sm text-foreground-muted">{row.category}</p>
                    <p className="mt-1 text-xs text-foreground-muted">
                      Criado em {formatDateTime(row.created_at)}
                      {row.created_by && names.get(row.created_by) ? ` por ${names.get(row.created_by)}` : ""} · Atualizado em{" "}
                      {formatDateTime(row.updated_at)}
                      {row.updated_by && names.get(row.updated_by) ? ` por ${names.get(row.updated_by)}` : ""}
                    </p>
                  </div>
                  <div className={cn("flex flex-wrap gap-2")}>
                    <Link href={`${editBase}/${row.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                      <Pencil aria-hidden /> Editar<span className="sr-only"> {row.title}</span>
                    </Link>
                    <Link href={publicHref(row.id)} target="_blank" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                      <Eye aria-hidden /> Prévia<span className="sr-only"> (abre em outra aba)</span>
                    </Link>
                    {row.status !== "published" ? (
                      <Button size="sm" onClick={() => setRowStatus(row, "published", `"${row.title}" foi publicado.`)}>
                        Publicar
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => setRowStatus(row, "draft", `"${row.title}" voltou para rascunho.`)}>
                        Despublicar
                      </Button>
                    )}
                    {row.status !== "archived" && (
                      <Button size="sm" variant="ghost" onClick={() => setRowStatus(row, "archived", `"${row.title}" foi arquivado.`)}>
                        Arquivar
                      </Button>
                    )}
                    <ConfirmDelete
                      label="Excluir"
                      title={`Excluir "${row.title}"?`}
                      description="O conteúdo e todos os arquivos dele serão apagados definitivamente. Isso não pode ser desfeito. Se quiser só tirar do ar, use Despublicar ou Arquivar."
                      onConfirm={() => remove(row)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
