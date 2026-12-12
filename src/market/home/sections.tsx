"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LISTING_CATEGORIES, LISTING_STATES } from "@/src/features/listing/constants/categories";
import { ButtonLink } from "@/src/ui";
import { cn } from "@/src/ui/cn";
import { Wordmark } from "@/src/ui/Wordmark";
import { FAQS, GUIDES, TRUST_POINTS, type Guide } from "./content";

export function SectionHeading({ id, title, intro }: { id: string; title: string; intro?: string }) {
  return (
    <div className="space-y-1">
      <h2 id={id} className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {intro && <p className="text-sm text-muted sm:text-base">{intro}</p>}
    </div>
  );
}

/** Why this is safer than a group chat. The one place the trust colour leads. */
export function TrustStrip() {
  return (
    <section aria-labelledby="trust-heading" className="rounded-[var(--radius-card)] border border-line bg-white p-5 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2.2fr)] lg:items-center lg:gap-10">
        <h2 id="trust-heading" className="max-w-xs text-xl font-semibold leading-tight tracking-tight sm:text-2xl">
          Built on the trust the community already has
        </h2>
        <ul className="grid gap-5 sm:grid-cols-3">
          {TRUST_POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-trust-tint text-trust-ink">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold sm:text-base">{title}</h3>
                <p className="mt-0.5 text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Three guides: for people looking for help, people vouching for a lister, and people offering a service. */
export function HowItWorks() {
  const [guide, setGuide] = useState<Guide>("find");
  const current = GUIDES[guide];
  const keys = Object.keys(GUIDES) as Guide[];

  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="space-y-5">
          <SectionHeading id="how-heading" title="How it works" intro="Simple whether you're looking for help or offering it." />
          <div
            role="tablist"
            aria-label="Choose a guide"
            className="grid w-full max-w-md grid-cols-3 gap-1 rounded-xl border border-line bg-white p-1"
          >
            {keys.map((key, index) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`how-tab-${key}`}
                aria-selected={guide === key}
                aria-controls="how-panel"
                tabIndex={guide === key ? 0 : -1}
                onClick={() => setGuide(key)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  const step = event.key === "ArrowRight" ? 1 : -1;
                  const next = keys[(index + step + keys.length) % keys.length];
                  setGuide(next);
                  document.getElementById(`how-tab-${next}`)?.focus();
                }}
                className={cn(
                  "min-h-10 rounded-lg px-2 py-1.5 text-center text-sm font-medium leading-tight transition-colors",
                  guide === key ? "bg-ink text-white" : "text-muted hover:text-ink",
                )}
              >
                {GUIDES[key].label}
              </button>
            ))}
          </div>
          <div>
            <Link
              href={current.cta.href}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
            >
              {current.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${guide}`}>
          {current.heading && (
            <div className="mb-6 space-y-1">
              <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{current.heading}</h3>
              {current.intro && <p className="text-sm text-muted sm:text-base">{current.intro}</p>}
            </div>
          )}
          <ol>
            {current.steps.map(({ icon: Icon, title, text, link }, i) => (
              <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
                {i < current.steps.length - 1 && (
                  <span aria-hidden="true" className="absolute bottom-1 left-5 top-12 w-px bg-line" />
                )}
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="pt-0.5">
                  <p className="text-xs font-medium text-faint">Step {i + 1}</p>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-0.5 max-w-md text-sm text-muted">
                    <StepText text={text} link={link} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** A step's text, with the words matching `link.label` turned into a link. */
function StepText({ text, link }: { text: string; link?: { label: string; href: string } }) {
  const at = link ? text.indexOf(link.label) : -1;
  if (!link || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <Link href={link.href} className="font-medium text-ink underline underline-offset-2">
        {link.label}
      </Link>
      {text.slice(at + link.label.length)}
    </>
  );
}

export function CtaBanner() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="rounded-[var(--radius-card)] bg-primary px-6 py-10 text-center text-white sm:px-10 sm:py-14"
    >
      <h2 id="cta-heading" className="mx-auto max-w-xl text-2xl font-semibold tracking-tight sm:text-4xl">
        Have a skill or service to offer?
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-white/70 sm:text-base">
        Cooking, tutoring, driving or tax help. List it for free and reach the community near you.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/sign-up?role=LISTER" variant="secondary" size="lg" className="border-transparent">
          Sign up to List
        </ButtonLink>
        <ButtonLink href="/search" size="lg" className="border border-white/30 hover:bg-white/10">
          Browse services
        </ButtonLink>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20">
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <SectionHeading id="faq-heading" title="Frequently asked questions" />
        </div>
        <div className="space-y-2 lg:col-span-8">
          {FAQS.map((item) => (
            <details key={item.q} className="group rounded-[var(--radius-card)] border border-line bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] px-4 py-3 font-medium sm:px-5 [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>
              <div className="space-y-3 px-4 pb-4 text-sm leading-relaxed text-muted sm:px-5 sm:pb-5">
                {item.a.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {item.steps && (
                  <ol className="list-decimal space-y-2 pl-5">
                    {item.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}
                {item.link && (
                  <Link href={item.link.href} className="inline-flex font-medium text-ink underline underline-offset-2">
                    {item.link.label}
                  </Link>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Services",
    links: LISTING_CATEGORIES.slice(0, 4).map((c) => ({ label: c, href: `/search?category=${encodeURIComponent(c)}` })),
  },
  {
    title: "States",
    links: LISTING_STATES.slice(0, 4).map((s) => ({ label: s.name, href: `/search?state=${s.code}` })),
  },
  {
    title: "Bhutanese Marketplace",
    links: [
      { label: "Sign up to List", href: "/sign-up?role=LISTER" },
      { label: "Sign up to Vouch", href: "/sign-up?role=BUYER" },
      { label: "Sign in", href: "/sign-in" },
      { label: "Get the app", href: "/app" },
    ],
  },
];

export function HomeFooter() {
  return (
    <footer className="border-t border-line pt-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Wordmark variant="one-line" className="h-6" />
          <p className="mt-2 max-w-xs text-sm text-muted">Trusted services from the Bhutanese community across Australia.</p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">{column.title}</h2>
              <ul className="mt-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="inline-flex min-h-10 items-center text-sm text-muted hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-8 flex flex-col gap-1 border-t border-line pt-4 text-sm text-faint sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Bhutanese Marketplace</p>
        <p className="flex gap-5">
          <Link href="/privacy" className="inline-flex min-h-10 items-center hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="inline-flex min-h-10 items-center hover:text-ink">
            Terms
          </Link>
        </p>
      </div>
    </footer>
  );
}
