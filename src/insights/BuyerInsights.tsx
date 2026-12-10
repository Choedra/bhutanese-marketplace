"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ChevronRight, ClipboardList, HandHeart, MessageSquareText, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
import { Alert, Skeleton } from "@/src/ui";
import { Legend, Panel, number } from "./InsightsScreen";

interface BuyerDashboard {
  servicesAvailedCount: number;
  uniqueProvidersUsed: number;
  servicesAvailedLast30Days: number;
  submittedReviewCount: number;
  approvedReviewCount: number;
  pendingReviewCount: number;
  rejectedReviewCount: number;
  pendingReviewInvitationCount: number;
  pendingVouchRequestsReceived: number;
  activeVouchesGiven: number;
}

async function getBuyerDashboard(): Promise<BuyerDashboard> {
  const response = await apiFetch("/api/v1/buyer/dashboard", { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not load your insights."));
  return response.json();
}

export function BuyerInsights() {
  const query = useQuery({ queryKey: ["buyer-dashboard"], queryFn: getBuyerDashboard });
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
        <p className="mt-1 text-sm text-muted">Your vouches, the services you have used and the reviews you have written.</p>
      </div>
      {query.isLoading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : query.data ? (
        <BuyerReport d={query.data} />
      ) : null}
    </div>
  );
}

function BuyerReport({ d }: { d: BuyerDashboard }) {
  return (
    <>
      <ToDo d={d} />
      <VouchingCard d={d} />
      <Panel title="Services used" icon={<HandHeart className="h-4 w-4" aria-hidden="true" />} link={{ href: "/me/history", label: "History" }}>
        <dl className="grid grid-cols-3 divide-x divide-line">
          {[
            { label: "In total", value: d.servicesAvailedCount },
            { label: "Last 30 days", value: d.servicesAvailedLast30Days },
            { label: "Listers used", value: d.uniqueProvidersUsed },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col px-4 first:pl-0 last:pr-0">
              <dt className="mt-1 text-xs leading-4 text-muted">{stat.label}</dt>
              <dd className="order-first text-2xl font-semibold tracking-tight">{number(stat.value)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <ReviewsCard d={d} />
    </>
  );
}

/** What is waiting for this member's answer. */
function ToDo({ d }: { d: BuyerDashboard }) {
  const items = [
    {
      count: d.pendingVouchRequestsReceived,
      text: d.pendingVouchRequestsReceived === 1 ? "lister is asking you to vouch for them" : "listers are asking you to vouch for them",
      href: "/me/requests",
      action: "Answer",
      icon: ClipboardList,
    },
    {
      count: d.pendingReviewInvitationCount,
      text: d.pendingReviewInvitationCount === 1 ? "service is waiting for your review" : "services are waiting for your review",
      href: "/me/history",
      action: "Review",
      icon: Star,
    },
  ].filter((item) => item.count > 0);

  if (items.length === 0) {
    return (
      <section className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-white p-4">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-trust" aria-hidden="true" />
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">You are all caught up.</span> No vouch requests or reviews are waiting for you.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
      <h2 className="px-5 pt-4 text-sm font-semibold">Waiting for you</h2>
      <ul className="mt-2 divide-y divide-line">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-wash">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{number(item.count)}</span>
              <span className="min-w-0 flex-1 text-sm">{item.text}</span>
              <span className="inline-flex items-center text-sm font-medium">
                {item.action}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function VouchingCard({ d }: { d: BuyerDashboard }) {
  const count = d.activeVouchesGiven;
  return (
    <Link href="/me/vouches" className="flex items-center gap-3.5 rounded-[var(--radius-card)] border border-line bg-trust-tint p-5 transition-colors hover:border-line-strong">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-trust text-white">
        <ShieldCheck className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-3xl font-semibold leading-none tracking-tight">{number(count)}</span>
        <span className="mt-1.5 block text-sm text-muted">
          {count === 0 ? "You have not vouched for anyone yet" : `${count === 1 ? "lister you vouch" : "listers you vouch"} for`}
        </span>
      </span>
      <span className="inline-flex items-center text-sm font-medium text-trust-ink">
        See all
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}

function ReviewsCard({ d }: { d: BuyerDashboard }) {
  const parts = [
    { label: "Published", value: d.approvedReviewCount, swatch: "bg-ink" },
    { label: "Being checked", value: d.pendingReviewCount, swatch: "bg-line-strong" },
    { label: "Not published", value: d.rejectedReviewCount, swatch: "bg-danger" },
  ];
  const total = d.submittedReviewCount;
  return (
    <Panel title="Your reviews" icon={<MessageSquareText className="h-4 w-4" aria-hidden="true" />} link={{ href: "/me/history", label: "History" }}>
      <p className="text-3xl font-semibold leading-none tracking-tight">{number(total)}</p>
      <p className="mt-1.5 text-sm text-muted">{total === 1 ? "Review written" : "Reviews written"}</p>
      {total > 0 ? (
        <div className="mt-5">
          <div className="flex h-2 gap-0.5" aria-hidden="true">
            {parts.filter((part) => part.value > 0).map((part) => (
              <span key={part.label} className={`rounded-full ${part.swatch}`} style={{ flexGrow: part.value }} />
            ))}
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {parts.map((part) => (
              <Legend key={part.label} swatch={part.swatch} label={part.label} value={part.value} />
            ))}
          </dl>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">After a lister records a service they did for you, you can review it from your history.</p>
      )}
    </Panel>
  );
}
