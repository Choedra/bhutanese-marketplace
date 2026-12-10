"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Eye, HandHeart, Lightbulb, ShieldCheck, Star, Store } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { BuyerInsights } from "./BuyerInsights";
import { Alert, Skeleton, cn } from "@/src/ui";

export interface Dashboard {
  totalListings: number;
  activeListings: number;
  inactiveListings: number;
  totalListingViews: number;
  averageRating: number | null;
  approvedReviewCount: number;
  activeVouchCount: number;
  servicesAvailedCount: number;
  uniqueBuyersServed: number;
  servicesAvailedLast30Days: number;
}

/** A lister needs this many active vouches to stay listed and to sign in. */
const MIN_VOUCHES = 2;
const STAR = "#f5a524";

async function getDashboard(): Promise<Dashboard> {
  const response = await apiFetch("/api/v1/lister/dashboard", { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not load your insights."));
  return response.json();
}

export const number = (value: number) => value.toLocaleString("en-AU");

export function InsightsScreen() {
  return (
    <RequireAuth>
      <Insights />
    </RequireAuth>
  );
}

function Insights() {
  const { user } = useSession();
  if (!user) return null;
  return user.accessType === "LISTER" ? <ListerInsights /> : <BuyerInsights />;
}

function ListerInsights() {
  const query = useQuery({ queryKey: ["lister-dashboard"], queryFn: getDashboard });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
        <p className="mt-1 text-sm text-muted">How your listings are doing, and how much the community trusts you.</p>
      </div>
      {query.isLoading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : query.data ? (
        <InsightsReport d={query.data} />
      ) : null}
    </div>
  );
}

export function InsightsReport({ d }: { d: Dashboard }) {
  return (
    <>
      <TrustCard d={d} />
      <ListingsCard d={d} />
      <ServicesCard d={d} />
      <NextSteps d={d} />
    </>
  );
}

export function Panel({ title, icon, link, children }: { title: string; icon: ReactNode; link: { href: string; label: string }; children: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-wash text-ink">{icon}</span>
          {title}
        </h2>
        <Link href={link.href} className="inline-flex items-center gap-0.5 text-sm font-medium text-muted hover:text-ink">
          {link.label}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function TrustCard({ d }: { d: Dashboard }) {
  const vouches = d.activeVouchCount;
  const enough = vouches >= MIN_VOUCHES;
  const rating = d.averageRating && d.approvedReviewCount > 0 ? d.averageRating : null;
  const segments = Math.max(MIN_VOUCHES + 3, Math.min(vouches, 10));
  return (
    <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
      <div className="bg-trust-tint p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-trust text-white">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-3xl font-semibold leading-none tracking-tight">{number(vouches)}</p>
              <p className="mt-1.5 text-sm text-muted">{vouches === 1 ? "member vouches" : "members vouch"} for you</p>
            </div>
          </div>
          <Link href="/me/vouches" className="inline-flex items-center gap-0.5 text-sm font-medium text-trust-ink hover:underline">
            See who
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 flex gap-1" aria-hidden="true">
          {Array.from({ length: segments }, (_, index) => (
            <span key={index} className={cn("h-1.5 flex-1 rounded-full", index < vouches ? "bg-trust" : "bg-surface")} />
          ))}
        </div>
        <p className={cn("mt-2.5 text-xs", enough ? "text-trust-ink" : "font-medium text-danger")}>
          {enough
            ? `You meet the minimum of ${MIN_VOUCHES} vouches. Each extra vouch builds more trust.`
            : `You need at least ${MIN_VOUCHES} vouches to stay listed.`}
        </p>
      </div>
      <Link href="/me/history" className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-wash">
        <div className="flex items-center gap-3.5">
          <Stars value={rating ?? 0} />
          <div>
            <p className="text-sm font-semibold">{rating ? `${rating.toFixed(1)} out of 5` : "No rating yet"}</p>
            <p className="text-xs text-muted">
              {d.approvedReviewCount === 0
                ? "Buyers' reviews will show here"
                : `From ${number(d.approvedReviewCount)} ${d.approvedReviewCount === 1 ? "review" : "reviews"}`}
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </section>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={value ? `${value.toFixed(1)} out of 5 stars` : "No rating yet"}>
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.max(0, Math.min(1, value - index));
        return (
          <span key={index} className="relative h-5 w-5">
            <Star className="absolute inset-0 h-5 w-5 text-line-strong" aria-hidden="true" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="h-5 w-5" style={{ color: STAR, fill: STAR }} aria-hidden="true" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function ListingsCard({ d }: { d: Dashboard }) {
  const total = d.activeListings + d.inactiveListings;
  const perListing = total > 0 ? Math.round(d.totalListingViews / total) : 0;
  return (
    <Panel title="Listings" icon={<Store className="h-4 w-4" aria-hidden="true" />} link={{ href: "/me/listings", label: "Manage" }}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-3xl font-semibold leading-none tracking-tight">
            {number(d.totalListingViews)}
            <Eye className="h-5 w-5 text-faint" aria-hidden="true" />
          </p>
          <p className="mt-1.5 text-sm text-muted">Total views</p>
        </div>
        {total > 0 && (
          <p className="text-right text-sm text-muted">
            About <span className="font-semibold text-ink">{number(perListing)}</span> per listing
          </p>
        )}
      </div>
      {total > 0 ? (
        <div className="mt-5">
          <div className="flex h-2 gap-0.5" aria-hidden="true">
            {d.activeListings > 0 && <span className="rounded-full bg-ink" style={{ flexGrow: d.activeListings }} />}
            {d.inactiveListings > 0 && <span className="rounded-full bg-line-strong" style={{ flexGrow: d.inactiveListings }} />}
          </div>
          <dl className="mt-3 flex gap-5 text-sm">
            <Legend swatch="bg-ink" label="Active" value={d.activeListings} />
            <Legend swatch="bg-line-strong" label="Inactive" value={d.inactiveListings} />
          </dl>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">
          You have no listings yet.{" "}
          <Link href="/post" className="font-medium text-ink underline">
            Post your first service
          </Link>
        </p>
      )}
    </Panel>
  );
}

export function Legend({ swatch, label, value }: { swatch: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("h-2.5 w-2.5 rounded-full", swatch)} aria-hidden="true" />
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{number(value)}</dd>
    </div>
  );
}

function ServicesCard({ d }: { d: Dashboard }) {
  const stats = [
    { label: "In total", value: d.servicesAvailedCount },
    { label: "Last 30 days", value: d.servicesAvailedLast30Days },
    { label: "Buyers served", value: d.uniqueBuyersServed },
  ];
  return (
    <Panel title="Services done" icon={<HandHeart className="h-4 w-4" aria-hidden="true" />} link={{ href: "/me/history", label: "History" }}>
      <dl className="grid grid-cols-3 divide-x divide-line">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col px-4 first:pl-0 last:pr-0">
            <dt className="mt-1 text-xs leading-4 text-muted">{stat.label}</dt>
            <dd className="order-first text-2xl font-semibold tracking-tight">{number(stat.value)}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function NextSteps({ d }: { d: Dashboard }) {
  const tips: Array<{ text: string; href: string; action: string }> = [];
  if (d.activeVouchCount < MIN_VOUCHES) tips.push({ text: "Ask people who know you to vouch for you.", href: "/me/requests", action: "Ask for a vouch" });
  if (d.totalListings > 0 && d.activeListings === 0) tips.push({ text: "None of your listings are active, so buyers can't find you.", href: "/me/listings", action: "My listings" });
  if (d.approvedReviewCount === 0) tips.push({ text: "After you help a buyer, record the service so they can review you.", href: "/me/history", action: "Go to history" });
  if (tips.length === 0) return null;
  return (
    <section className="rounded-[var(--radius-card)] border border-dashed border-line-strong p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Lightbulb className="h-4 w-4" style={{ color: STAR }} aria-hidden="true" />
        Ways to grow
      </h2>
      <ul className="mt-3 space-y-3">
        {tips.map((tip) => (
          <li key={tip.href} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-muted">{tip.text}</span>
            <Link href={tip.href} className="inline-flex items-center font-medium text-ink hover:underline">
              {tip.action}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
