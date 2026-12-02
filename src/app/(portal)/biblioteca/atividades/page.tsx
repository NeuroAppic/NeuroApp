import { CalendarClock, GraduationCap, Paperclip } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { CategoryFilter, EmptyLibrary, LibraryLayout } from "@/features/library/library-layout";
import { formatDate, formatDateOnly, type LibraryActivity } from "@/lib/library/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atividades · Biblioteca" };
// Conteúdo muda quando a equipe publica: sempre do banco, sem cache.
export const dynamic = "force-dynamic";

type ActivityCard = Pick<LibraryActivity, "id" | "title" | "subject" | "teacher_name" | "due_date" | "published_at"> & {
  library_activity_files: { count: number }[];
};

export default async function AtividadesPage({ searchParams }: PageProps<"/biblioteca/atividades">) {
  const { materia } = await searchParams;
  const subject = typeof materia === "string" && materia.length <= 60 ? materia : null;

  if (!isSupabaseConfigured()) {
    return (
      <LibraryLayout section="atividades" title="Atividades">
        <Notice tone="sky">A Biblioteca não está disponível neste ambiente.</Notice>
      </LibraryLayout>
    );
  }

  const supabase = await getServerSupabase();
  // Pelo RLS, o público só recebe atividades publicadas.
  const { data } = await supabase
    .from("library_activities")
    .select("id, title, subject, teacher_name, due_date, published_at, library_activity_files(count)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(200);
  const all = (data ?? []) as unknown as ActivityCard[];
  const subjects = [...new Set(all.map((a) => a.subject))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const activities = subject ? all.filter((a) => a.subject === subject) : all;

  return (
    <LibraryLayout
      section="atividades"
      title="Atividades"
      description="Materiais publicados pelos professores. Abra para ver os detalhes, os arquivos e o prazo."
    >
      {subjects.length > 1 && (
        <CategoryFilter
          basePath="/biblioteca/atividades"
          label="Filtrar por matéria"
          param="materia"
          options={subjects.map((s) => ({ id: s, label: s }))}
          active={subject}
        />
      )}

      {activities.length === 0 ? (
        <EmptyLibrary>Ainda não há atividades publicadas{subject ? " nesta matéria" : ""}.</EmptyLibrary>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {activities.map((a) => {
            const files = a.library_activity_files[0]?.count ?? 0;
            return (
              <li key={a.id}>
                <Link
                  href={`/biblioteca/atividades/${a.id}`}
                  className="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-soft transition-colors hover:border-accent/50"
                >
                  <span className="text-sm font-semibold text-accent">{a.subject}</span>
                  <span className="mt-1 text-lg leading-snug font-semibold">{a.title}</span>
                  <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="size-4" aria-hidden />
                      {a.teacher_name}
                    </span>
                    {a.published_at && <span>Publicada em {formatDate(a.published_at)}</span>}
                  </span>
                  <span className="mt-3 flex flex-wrap gap-2 text-sm">
                    {a.due_date && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 font-semibold">
                        <CalendarClock className="size-4" aria-hidden />
                        Entrega até {formatDateOnly(a.due_date)}
                      </span>
                    )}
                    {files > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-semibold">
                        <Paperclip className="size-4" aria-hidden />
                        {files} {files === 1 ? "arquivo" : "arquivos"}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </LibraryLayout>
  );
}
