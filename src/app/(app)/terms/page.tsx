import { ArrowRight, BadgeCheck, Search, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, legalLink } from "@/src/legal/LegalPage";
import { TERMS_DOCS, TERMS_LAST_UPDATED, termsHref, type TermsAudience } from "@/src/legal/terms";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The User, Lister and Voucher Terms for Bhutanese Marketplace, and which ones apply to you.",
};

const CARDS: { audience: TermsAudience; icon: typeof Search; when: string }[] = [
  { audience: "users", icon: Search, when: "You agree to these when you use the Platform or sign up." },
  { audience: "listers", icon: Store, when: "You agree to these when you sign up as a Lister." },
  { audience: "vouchers", icon: BadgeCheck, when: "You agree to these when you accept a vouch request." },
];

export default function TermsOverviewPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      summary="Which terms apply depends on how you use Bhutanese Marketplace. Each set starts with the same General Terms, followed by terms for that role."
      updated={TERMS_LAST_UPDATED}
    >
      <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
        {CARDS.map(({ audience, icon: Icon, when }) => {
          const doc = TERMS_DOCS[audience];
          return (
            <li key={audience}>
              <Link
                href={termsHref(audience)}
                className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-5 transition-colors hover:border-line-strong sm:p-6"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-wash">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-4 text-lg font-semibold tracking-tight">{doc.title}</span>
                <span className="mt-1.5 text-sm leading-6 text-muted">{doc.summary}</span>
                <span className="mt-3 flex-1 text-sm leading-6">{when}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium">
                  Read the {doc.title}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-8 text-sm text-muted">
        How we handle your information is covered in our{" "}
        <Link href="/privacy" className={legalLink}>
          Privacy Policy
        </Link>
        .
      </p>
    </LegalPage>
  );
}
