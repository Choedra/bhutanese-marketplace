import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalPage, legalLink } from "@/src/legal/LegalPage";
import {
  GENERAL_TERMS,
  TERMS_AUDIENCES,
  TERMS_DOCS,
  TERMS_LAST_UPDATED,
  termsHref,
  type Clause,
  type TermsAudience,
} from "@/src/legal/terms";
import { cn } from "@/src/ui/cn";

type Params = { audience: string };

const isAudience = (value: string): value is TermsAudience => (TERMS_AUDIENCES as string[]).includes(value);

export function generateStaticParams() {
  return TERMS_AUDIENCES.map((audience) => ({ audience }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { audience } = await params;
  if (!isAudience(audience)) return {};
  const doc = TERMS_DOCS[audience];
  return { title: doc.title, description: doc.summary };
}

function ClauseList({ clauses }: { clauses: Clause[] }) {
  return (
    <ol className="space-y-7">
      {clauses.map((c) => (
        <li key={c.id} id={`clause-${c.id}`} className="scroll-mt-24">
          <h3 className="text-base font-semibold">
            <span className="mr-2 tabular-nums text-faint">{c.id}.</span>
            {c.title}
          </h3>
          <div className="mt-2 text-[15px] leading-7 text-muted">{c.body}</div>
        </li>
      ))}
    </ol>
  );
}

export default async function TermsPage({ params }: { params: Promise<Params> }) {
  const { audience } = await params;
  if (!isAudience(audience)) notFound();
  const doc = TERMS_DOCS[audience];

  return (
    <LegalPage
      eyebrow={
        <Link href={termsHref()} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Terms and Conditions
        </Link>
      }
      title={doc.title}
      summary={doc.summary}
      updated={TERMS_LAST_UPDATED}
      nav={
        <nav aria-label="Other terms" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-3 sm:mx-0 sm:px-0">
          {TERMS_AUDIENCES.map((a) => {
            const active = a === audience;
            return (
              <Link
                key={a}
                href={termsHref(a)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors",
                  active ? "bg-ink text-white" : "border border-line bg-white hover:border-line-strong",
                )}
              >
                {TERMS_DOCS[a].title}
              </Link>
            );
          })}
        </nav>
      }
      toc={[
        { id: "part-1", label: "Part 1. General Terms" },
        { id: "part-2", label: `Part 2. ${doc.partTwoTitle}` },
      ]}
    >
      <p className="mb-8 rounded-[var(--radius-card)] bg-wash p-4 text-sm leading-6 text-muted">
        Part 1 is the same for everyone. Part 2 covers what&apos;s specific to{" "}
        {doc.title.replace(" Terms", "").toLowerCase()}s.
      </p>
      <section id="part-1" className="scroll-mt-24">
        <h2 className="mb-6 text-xl font-semibold tracking-tight">Part 1. General Terms</h2>
        <ClauseList clauses={GENERAL_TERMS} />
      </section>
      <section id="part-2" className="mt-12 scroll-mt-24 border-t border-line pt-10">
        <h2 className="mb-6 text-xl font-semibold tracking-tight">Part 2. {doc.partTwoTitle}</h2>
        <ClauseList clauses={doc.clauses} />
      </section>
      <p className="mt-12 border-t border-line pt-6 text-sm text-muted">
        See also our{" "}
        <Link href="/privacy" className={legalLink}>
          Privacy Policy
        </Link>
        .
      </p>
    </LegalPage>
  );
}
