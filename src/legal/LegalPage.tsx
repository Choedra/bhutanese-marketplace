import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/src/ui/cn";

export type TocItem = { id: string; label: string };

export const legalLink =
  "font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink";

/**
 * Frame for the Privacy Policy and Terms pages: title, summary and date, then the text with a
 * contents list. The list sits beside the text on wide screens and folds into a "On this page"
 * box on phones, so the text starts near the top.
 */
export function LegalPage({
  eyebrow,
  title,
  summary,
  updated,
  toc,
  nav,
  children,
}: {
  eyebrow?: ReactNode;
  title: string;
  summary: string;
  updated: string;
  toc?: TocItem[];
  /** Under the header, e.g. links between the User, Lister and Voucher Terms. */
  nav?: ReactNode;
  children: ReactNode;
}) {
  const hasToc = Boolean(toc && toc.length > 0);
  return (
    <div>
      <header className="max-w-2xl space-y-3 pb-8">
        {eyebrow}
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="text-base leading-7 text-muted">{summary}</p>
        <p className="text-sm text-faint">Last updated {updated}</p>
        {nav}
      </header>

      <div className={cn("border-t border-line pt-8", hasToc && "grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12")}>
        {toc && hasToc && (
          <aside className="lg:order-none">
            <details className="group rounded-[var(--radius-card)] border border-line bg-white lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                On this page
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <Toc items={toc} className="border-t border-line p-2" />
            </details>
            <nav aria-label="On this page" className="hidden lg:sticky lg:top-24 lg:block">
              <p className="mb-2 px-3 text-sm font-semibold">On this page</p>
              <Toc items={toc} />
            </nav>
          </aside>
        )}
        {/* Long text stays at a readable line length; pages without contents (the Terms overview) use the full width. */}
        <article className={cn("min-w-0", hasToc && "max-w-2xl")}>{children}</article>
      </div>
    </div>
  );
}

function Toc({ items, className }: { items: TocItem[]; className?: string }) {
  return (
    <ol className={`space-y-0.5 text-sm ${className ?? ""}`}>
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            className="flex min-h-9 items-center rounded-lg px-3 text-muted transition-colors hover:bg-wash hover:text-ink"
          >
            {item.label}
          </a>
        </li>
      ))}
    </ol>
  );
}
