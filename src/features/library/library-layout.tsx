import { ExternalLink, FileText, Music, Tv } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Notice } from "@/components/ui/notice";
import { YOUTUBE_KIDS_URL } from "@/lib/library/youtube";
import { cn } from "@/lib/utils";

export const LIBRARY_SECTIONS = [
  { id: "atividades", href: "/biblioteca/atividades", label: "Atividades", icon: FileText },
  { id: "videos", href: "/biblioteca/videos", label: "Desenhos e vídeos", icon: Tv },
  { id: "musicas", href: "/biblioteca/musicas", label: "Músicas", icon: Music },
] as const;

type SectionId = (typeof LIBRARY_SECTIONS)[number]["id"];

/** Moldura das páginas da Biblioteca: título, abas das três áreas e acesso ao YouTube Kids. */
export function LibraryLayout({
  section,
  title,
  description,
  children,
}: {
  section?: SectionId;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-sm font-semibold text-accent">
        <Link href="/biblioteca" className="underline-offset-4 hover:underline">
          Biblioteca
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-foreground-muted">{description}</p>}

      {section && (
        <nav aria-label="Áreas da Biblioteca" className="mt-6 overflow-x-auto">
          <ul className="flex gap-2">
            {LIBRARY_SECTIONS.map(({ id, href, label, icon: Icon }) => (
              <li key={id}>
                <Link
                  href={href}
                  aria-current={section === id ? "page" : undefined}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold whitespace-nowrap hover:bg-surface-muted aria-[current=page]:border-accent aria-[current=page]:bg-primary-soft"
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-6">{children}</div>
    </div>
  );
}

/** Acesso ao YouTube Kids: sempre fora do Neuro App (não é incorporado). */
export function YouTubeKidsLink({ className }: { className?: string }) {
  return (
    <a
      href={YOUTUBE_KIDS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-hover",
        className,
      )}
    >
      Abrir YouTube Kids
      <ExternalLink className="size-4" aria-hidden />
      <span className="sr-only">(abre fora do Neuro App, em outra aba)</span>
    </a>
  );
}

export function EmptyLibrary({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center text-foreground-muted">
      {children}
    </div>
  );
}

export function DraftNotice({ status }: { status: string }) {
  if (status === "published") return null;
  return (
    <Notice tone="sky" className="mb-6" role="status">
      <p>
        <strong>Prévia da equipe:</strong> este conteúdo está como {status === "draft" ? "rascunho" : "arquivado"} e não
        aparece para o público.
      </p>
    </Notice>
  );
}

/** Filtro por categoria como links (funciona sem JavaScript e com o teclado). */
export function CategoryFilter({
  basePath,
  label,
  options,
  active,
  param = "categoria",
}: {
  basePath: string;
  label: string;
  options: readonly { id: string; label: string }[];
  active: string | null;
  param?: string;
}) {
  const chip =
    "inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold whitespace-nowrap hover:bg-surface-muted aria-[current=true]:border-accent aria-[current=true]:bg-primary-soft";
  return (
    <nav aria-label={label} className="mb-6 overflow-x-auto">
      <ul className="flex gap-2 pb-1">
        <li>
          <Link href={basePath} aria-current={active === null ? "true" : undefined} className={chip}>
            Todos
          </Link>
        </li>
        {options.map((o) => (
          <li key={o.id}>
            <Link
              href={`${basePath}?${param}=${encodeURIComponent(o.id)}`}
              aria-current={active === o.id ? "true" : undefined}
              className={chip}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
