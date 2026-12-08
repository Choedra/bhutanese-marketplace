"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
import { RequireAuth } from "@/src/session/RequireAuth";
import { Alert, Skeleton } from "@/src/ui";

interface Dashboard {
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

async function getDashboard(): Promise<Dashboard> {
  const response = await apiFetch("/api/v1/lister/dashboard", { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not load your insights."));
  return response.json();
}

export function InsightsScreen() {
  return (
    <RequireAuth>
      <Insights />
    </RequireAuth>
  );
}

function Insights() {
  const query = useQuery({ queryKey: ["lister-dashboard"], queryFn: getDashboard });

  if (query.isLoading) {
    return (
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
    );
  }
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;

  const d = query.data;
  if (!d) return null;
  const sections: Array<{ title: string; tiles: Array<{ label: string; value: string; href?: string }> }> = [
    {
      title: "Trust",
      tiles: [
        { label: "Vouches", value: String(d.activeVouchCount), href: "/me/vouches" },
        { label: "Rating", value: d.averageRating ? d.averageRating.toFixed(1) : "None yet" },
        { label: "Reviews", value: String(d.approvedReviewCount), href: "/me/history" },
      ],
    },
    {
      title: "Listings",
      tiles: [
        { label: "Views", value: String(d.totalListingViews) },
        { label: "Active", value: String(d.activeListings), href: "/me/listings" },
        { label: "Inactive", value: String(d.inactiveListings), href: "/me/listings" },
      ],
    },
    {
      title: "Services done",
      tiles: [
        { label: "In total", value: String(d.servicesAvailedCount), href: "/me/history" },
        { label: "Last 30 days", value: String(d.servicesAvailedLast30Days) },
        { label: "Buyers served", value: String(d.uniqueBuyersServed) },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
        <p className="mt-1 text-sm text-muted">How your listings are doing.</p>
      </div>
      {sections.map((section) => (
        <section key={section.title} className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>
          <dl className="grid grid-cols-3 gap-3">
            {section.tiles.map((tile) => {
              const body = (
                <>
                  <dd className="text-2xl font-semibold tracking-tight">{tile.value}</dd>
                  <dt className="mt-0.5 text-xs text-muted">{tile.label}</dt>
                </>
              );
              const classes = "flex flex-col-reverse justify-end rounded-[var(--radius-card)] border border-line bg-white p-4";
              return tile.href ? (
                <Link key={tile.label} href={tile.href} className={`${classes} transition-colors hover:bg-wash`}>
                  {body}
                </Link>
              ) : (
                <div key={tile.label} className={classes}>
                  {body}
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}
