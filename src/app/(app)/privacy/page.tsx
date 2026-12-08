import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, legalLink } from "@/src/legal/LegalPage";
import { PRIVACY_LAST_UPDATED, PRIVACY_SECTIONS } from "@/src/legal/privacy";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Bhutanese Marketplace collects, uses, shares and protects personal information.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="What we collect, why we collect it, who can see it, and how you can access or delete it."
      updated={PRIVACY_LAST_UPDATED}
      toc={PRIVACY_SECTIONS.map((s, i) => ({ id: s.id, label: `${i + 1}. ${s.title}` }))}
    >
      {PRIVACY_SECTIONS.map((s, i) => (
        <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-line py-8 first:border-t-0 first:pt-0">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">
            <span className="mr-2 tabular-nums text-faint">{i + 1}.</span>
            {s.title}
          </h2>
          <div className="space-y-4 text-[15px] leading-7 text-muted">{s.body}</div>
        </section>
      ))}
      <p className="border-t border-line pt-6 text-sm text-muted">
        See also our{" "}
        <Link href="/terms" className={legalLink}>
          Terms and Conditions
        </Link>
        .
      </p>
    </LegalPage>
  );
}
