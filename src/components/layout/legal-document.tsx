import type { ReactNode } from "react";
import { LEGAL_ENTITY_PENDING } from "@/lib/legal";

export function LegalDocument({ title, updatedAt, children }: { title: string; updatedAt: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {LEGAL_ENTITY_PENDING && (
        <p className="mb-4 rounded-xl bg-sky-soft p-3 text-sm">
          <strong>Em preparação:</strong> os dados de identificação do responsável e do encarregado (entre
          colchetes) ainda serão preenchidos. Documento sujeito a revisão jurídica.
        </p>
      )}
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-foreground-muted">Atualizado em {updatedAt}</p>
      <div className="mt-6 space-y-4 leading-relaxed [&_a]:font-semibold [&_a]:text-accent [&_a]:underline [&_h2]:mt-10 [&_h2]:scroll-mt-20 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_td]:border [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:border [&_th]:border-border [&_th]:bg-surface-muted [&_th]:p-2 [&_th]:text-left [&_ul]:space-y-1.5">
        {children}
      </div>
    </article>
  );
}

/** Tabela larga com rolagem própria no celular (a página não rola para o lado). */
export function LegalTable({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
