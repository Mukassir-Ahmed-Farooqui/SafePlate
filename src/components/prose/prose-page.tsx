/** Long-form text pages: readable measure, clear hierarchy, no decoration. */
export function ProsePage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <article className="container max-w-3xl py-10">
      <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
      {updated && <p className="mt-2 text-sm text-muted-foreground">{updated}</p>}
      <div className="mt-8 max-w-prose space-y-4 leading-relaxed [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:font-semibold [&_li]:ms-5 [&_li]:list-disc [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_table]:w-full [&_td]:border-b [&_td]:py-1.5 [&_td]:pe-3 [&_th]:border-b [&_th]:py-1.5 [&_th]:pe-3 [&_th]:text-start">
        {children}
      </div>
    </article>
  );
}

/**
 * For a language other than English: translated headings, a short summary under each, then the full English text
 * (the authoritative version) in a disclosure, marked as English so screen readers switch voice.
 */
export function TranslatedSummary({ sections, note, fullLabel, extra, children }: {
  sections: { h: string; s: string }[]; note: string; fullLabel: string; extra?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <>
      <p className="rounded border bg-surface p-3 text-sm text-muted-foreground">{note}</p>
      {sections.map((x) => (
        <section key={x.h}>
          <h2>{x.h}</h2>
          <p>{x.s}</p>
        </section>
      ))}
      {extra}
      <details className="mt-10 rounded border p-4">
        <summary className="cursor-pointer font-semibold">{fullLabel}</summary>
        <div lang="en" dir="ltr" className="mt-4 space-y-4 text-start">{children}</div>
      </details>
    </>
  );
}
