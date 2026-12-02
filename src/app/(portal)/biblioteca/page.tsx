import type { Metadata } from "next";
import Link from "next/link";
import { LIBRARY_SECTIONS, LibraryLayout, YouTubeKidsLink } from "@/features/library/library-layout";

export const metadata: Metadata = { title: "Biblioteca" };

const DESCRIPTIONS: Record<(typeof LIBRARY_SECTIONS)[number]["id"], string> = {
  atividades: "Materiais e tarefas enviados pelos professores para ver e baixar.",
  videos: "Desenhos, histórias e vídeos educativos escolhidos pela equipe.",
  musicas: "Cantigas, canções educativas e músicas para relaxar ou dançar.",
};

export default function BibliotecaPage() {
  return (
    <LibraryLayout
      title="Biblioteca"
      description="Atividades da escola, desenhos e músicas, escolhidos com cuidado pela equipe do Neuro App."
    >
      <ul className="grid gap-4 sm:grid-cols-3">
        {LIBRARY_SECTIONS.map(({ id, href, label, icon: Icon }) => (
          <li key={id}>
            <Link
              href={href}
              className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-soft transition-colors hover:border-accent/50 hover:bg-primary-soft/40"
            >
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary-soft text-accent" aria-hidden>
                <Icon className="size-6" />
              </span>
              <span className="text-xl font-semibold">{label}</span>
              <span className="text-foreground-muted">{DESCRIPTIONS[id]}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="youtube-kids" className="mt-8 rounded-2xl border border-border bg-surface-muted/60 p-5 sm:p-6">
        <h2 id="youtube-kids" className="text-lg font-semibold">
          YouTube Kids
        </h2>
        <p className="mt-1 max-w-2xl text-foreground-muted">
          O aplicativo do YouTube feito para crianças, com controles para os responsáveis. Ele abre em outra aba, fora do
          Neuro App.
        </p>
        <YouTubeKidsLink className="mt-4" />
      </section>
    </LibraryLayout>
  );
}
