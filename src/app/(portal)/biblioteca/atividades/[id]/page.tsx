import { CalendarClock, GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActivityFiles } from "@/features/library/activity-files";
import { DraftNotice, LibraryLayout } from "@/features/library/library-layout";
import {
  ACTIVITY_FILE_COLUMNS,
  ACTIVITY_COLUMNS,
  formatDate,
  formatDateOnly,
  type LibraryActivity,
  type LibraryActivityFile,
} from "@/lib/library/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atividade · Biblioteca" };
export const dynamic = "force-dynamic";

export default async function AtividadePage({ params }: PageProps<"/biblioteca/atividades/[id]">) {
  const { id } = await params;
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getServerSupabase();
  // RLS: o público só encontra atividades publicadas; a equipe da Biblioteca vê a prévia.
  const [{ data: activity }, { data: files }] = await Promise.all([
    supabase.from("library_activities").select(ACTIVITY_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("library_activity_files").select(ACTIVITY_FILE_COLUMNS).eq("activity_id", id).order("sort_order"),
  ]);
  if (!activity) notFound();
  const a = activity as LibraryActivity;
  const attachments = (files ?? []) as LibraryActivityFile[];

  return (
    <LibraryLayout section="atividades" title={a.title}>
      <DraftNotice status={a.status} />
      <dl className="grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-foreground-muted">Matéria</dt>
          <dd className="font-semibold">{a.subject}</dd>
        </div>
        <div>
          <dt className="text-sm text-foreground-muted">Professor(a)</dt>
          <dd className="inline-flex items-center gap-1.5 font-semibold">
            <GraduationCap className="size-4" aria-hidden />
            {a.teacher_name}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-foreground-muted">Prazo de entrega</dt>
          <dd className="inline-flex items-center gap-1.5 font-semibold">
            <CalendarClock className="size-4" aria-hidden />
            {a.due_date ? formatDateOnly(a.due_date) : "Sem prazo"}
          </dd>
        </div>
        {a.published_at && (
          <div className="sm:col-span-3">
            <dt className="sr-only">Publicação</dt>
            <dd className="text-sm text-foreground-muted">Publicada em {formatDate(a.published_at)}</dd>
          </div>
        )}
      </dl>

      {a.description && (
        <section aria-labelledby="descricao" className="mt-6">
          <h2 id="descricao" className="text-xl font-semibold">
            O que fazer
          </h2>
          {/* Texto simples: o React escapa tudo; quebras de linha preservadas. */}
          <p className="mt-2 leading-relaxed whitespace-pre-line">{a.description}</p>
        </section>
      )}

      <section aria-labelledby="arquivos" className="mt-8">
        <h2 id="arquivos" className="text-xl font-semibold">
          Arquivos
        </h2>
        <div className="mt-3">
          {attachments.length === 0 ? (
            <p className="text-foreground-muted">Esta atividade não tem arquivos anexados.</p>
          ) : (
            <ActivityFiles files={attachments} />
          )}
        </div>
      </section>
    </LibraryLayout>
  );
}
