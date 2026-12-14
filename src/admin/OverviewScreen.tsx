"use client";

import { useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { ArrowRight, BarChart3, Table2 } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { LISTING_CATEGORIES } from "@/src/features/listing/constants/categories";
import { searchListings } from "@/src/features/listing/api/searchListings";
import { formatLocation, formatPrice } from "@/src/market/format";
import { Alert, cn, Skeleton } from "@/src/ui";
import { AdminPage } from "./AdminPage";
import { AreaChart, BarList } from "./charts";
import { getCases, getFeedbackAnalytics, getOverview, getVisits, type Overview, type VisitAnalytics } from "./api";
import { StatusBadge, when } from "./Queue";

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];
const number = new Intl.NumberFormat("en-AU");

export function OverviewScreen() {
  const [range, setRange] = useState<Range>(30);
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: getOverview, staleTime: 30_000 });
  const visits = useQuery({
    queryKey: ["admin", "visits", range],
    queryFn: () => getVisits(range),
    staleTime: 60_000,
    // Keep the last chart on screen (dimmed) while another range loads.
    placeholderData: (previous) => previous,
  });

  return (
    <AdminPage
      wide
      title="Overview"
      description="How the marketplace is doing, and what needs your attention."
      actions={<RangePicker value={range} onChange={setRange} />}
    >
      {overview.isError && <Alert tone="error">{overview.error.message}</Alert>}

      <Link href="/admin/users" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">View users and state statistics <ArrowRight className="h-4 w-4"/></Link>
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Members"
          value={overview.data?.totalUsers}
          note={overview.data && `+${number.format(overview.data.newUsersLast7Days)} this week · ${number.format(overview.data.activeUsers)} active`}
        />
        <Kpi
          label="Live listings"
          value={overview.data?.activeListings}
          note={overview.data && `+${number.format(overview.data.newListingsLast7Days)} this week · ${number.format(overview.data.totalListings)} in total`}
        />
        <Kpi
          label={`Visits, last ${range} days`}
          value={visits.data?.periodTotal}
          note={visits.data && `${number.format(visits.data.total)} since tracking began`}
          dimmed={visits.isPlaceholderData}
        />
        <Kpi label="Waiting for a decision" value={overview.data && openCases(overview.data)} note="Across all moderation queues" />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <VisitsCard range={range} query={visits} />
        <Panel title="Needs attention" subtitle="Open items in each queue">
          {overview.data ? (
            <BarList
              items={[
                { label: "Scam reports", value: overview.data.pendingScamReportCount, href: "/admin/reports" },
                { label: "Withdrawals", value: overview.data.pendingVouchWithdrawalCount, href: "/admin/withdrawals" },
                { label: "Appeals", value: overview.data.pendingAppealCount, href: "/admin/appeals" },
                { label: "Reviews", value: overview.data.pendingReviewCount, href: "/admin/reviews" },
                { label: "Feedback", value: overview.data.unresolvedFeedbackCount, href: "/admin/feedback" },
              ]}
            />
          ) : (
            <Skeleton className="h-52 w-full" />
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CategoriesCard />
        <FeedbackCard />
      </div>

      <NewestListings />
      <LatestReports />
    </AdminPage>
  );
}

function openCases(d: Overview) {
  return (
    d.pendingScamReportCount + d.pendingVouchWithdrawalCount + d.pendingAppealCount + d.pendingReviewCount + d.unresolvedFeedbackCount
  );
}

function RangePicker({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
  return (
    <div role="radiogroup" aria-label="Website visits period" className="inline-flex rounded-xl bg-wash p-1">
      {RANGES.map((days) => (
        <button
          key={days}
          type="button"
          role="radio"
          aria-checked={value === days}
          onClick={() => onChange(days)}
          className={cn(
            "min-h-9 rounded-lg px-3 text-sm font-medium",
            value === days ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {days} days
        </button>
      ))}
    </div>
  );
}

function Kpi({ label, value, note, dimmed }: { label: string; value?: number; note?: string | false; dimmed?: boolean }) {
  return (
    <div className={cn("rounded-[var(--radius-card)] border border-line bg-white p-4 transition-opacity", dimmed && "opacity-60")}>
      <p className="text-sm text-muted">{label}</p>
      {typeof value === "number" ? (
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{number.format(value)}</p>
      ) : (
        <Skeleton className="mt-2 h-8 w-20" />
      )}
      {note && <p className="mt-1 text-xs text-faint">{note}</p>}
    </div>
  );
}

function Panel({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0 rounded-[var(--radius-card)] border border-line bg-white p-4 sm:p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function LinkAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-9 shrink-0 items-center gap-1 text-sm font-medium text-muted hover:text-ink">
      {children} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

function VisitsCard({ range, query }: { range: Range; query: UseQueryResult<VisitAnalytics, Error> }) {
  const [asTable, setAsTable] = useState(false);
  const points = (query.data?.days ?? []).map((day) => ({ date: day.date, value: day.visits }));

  return (
    <Panel
      className="lg:col-span-2"
      title="Website visits"
      subtitle={`Unique visitors per day, last ${range} days (UTC)`}
      action={
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-muted hover:bg-wash hover:text-ink"
        >
          {asTable ? <BarChart3 className="h-4 w-4" aria-hidden="true" /> : <Table2 className="h-4 w-4" aria-hidden="true" />}
          {asTable ? "Chart" : "Table"}
        </button>
      }
    >
      {query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : !query.data ? (
        <Skeleton className="h-[220px] w-full" />
      ) : asTable ? (
        <div className="max-h-[220px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white text-left text-xs text-faint">
              <tr>
                <th className="py-2 font-medium">Day</th>
                <th className="py-2 text-right font-medium">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...points].reverse().map((point) => (
                <tr key={point.date}>
                  <td className="py-1.5">{when(point.date)}</td>
                  <td className="py-1.5 text-right tabular-nums">{number.format(point.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}>
          <AreaChart points={points} label={`Website visits per day, last ${range} days`} unit="visits" />
          {query.data.periodTotal === 0 && (
            <p className="mt-2 text-xs text-muted">
              No visits in this period. Visits are only counted on bhutanesemarketplace.au, not on test addresses.
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function CategoriesCard() {
  const results = useQueries({
    queries: LISTING_CATEGORIES.map((category) => ({
      queryKey: ["admin", "category-count", category],
      queryFn: () => searchListings({ category, page: 1, size: 1 }),
      staleTime: 60_000,
    })),
  });
  const ready = results.every((r) => r.data);
  const failed = results.some((r) => r.isError);
  const items = LISTING_CATEGORIES.map((category, i) => ({
    label: category,
    value: results[i].data?.totalElements ?? 0,
  })).sort((a, b) => b.value - a.value);

  return (
    <Panel title="Live listings by category">
      {failed ? <Alert tone="error">Could not load listing counts.</Alert> : ready ? <BarList items={items} /> : <Skeleton className="h-72 w-full" />}
    </Panel>
  );
}

function FeedbackCard() {
  const query = useQuery({ queryKey: ["admin", "feedback-analytics"], queryFn: getFeedbackAnalytics, staleTime: 60_000 });
  const d = query.data;
  const percent = (value: number) => `${Math.round(value)}%`;

  return (
    <Panel title="Feedback" action={<LinkAction href="/admin/feedback">Open</LinkAction>}>
      {query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : !d ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "New this week", value: number.format(d.newThisWeek) },
              { label: "Unresolved", value: number.format(d.unresolvedCount) },
              { label: "From listers", value: percent(d.fromListersPercent) },
              { label: "Found it easy, 30 days", value: percent(d.easyMicroFeedbackPercent30Days) },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end rounded-xl bg-wash p-3">
                <dt className="mt-0.5 text-xs text-muted">{stat.label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h3 className="mb-2 text-sm font-medium">Recurring themes</h3>
            <BarList
              items={d.recurringThemes.slice(0, 5).map((theme) => ({ label: theme.themeLabel, value: theme.count }))}
              emptyText="No recurring themes yet."
            />
          </div>
        </div>
      )}
    </Panel>
  );
}

/** Lets a wide table scroll sideways on phones without breaking the card's padding. */
function TableFrame({ children }: { children: ReactNode }) {
  return <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">{children}</div>;
}

const th = "whitespace-nowrap py-2 pr-4 text-left text-xs font-medium text-faint last:pr-0";
const td = "whitespace-nowrap py-2.5 pr-4 last:pr-0";

function NewestListings() {
  const query = useQuery({
    queryKey: ["admin", "newest-listings"],
    queryFn: () => searchListings({ page: 1, size: 8 }),
    staleTime: 60_000,
  });
  const listings = query.data?.listings ?? [];

  return (
    <Panel title="Newest listings">
      {query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : !query.data ? (
        <Skeleton className="h-64 w-full" />
      ) : listings.length === 0 ? (
        <p className="text-sm text-muted">No live listings yet.</p>
      ) : (
        <TableFrame>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Listing</th>
                <th className={th}>Category</th>
                <th className={th}>Location</th>
                <th className={th}>Lister</th>
                <th className={cn(th, "text-right")}>Price</th>
                <th className={cn(th, "text-right")}>Views</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {listings.map((listing) => (
                <tr key={listing.id} className="hover:bg-wash/60">
                  <td className={cn(td, "max-w-56 truncate font-medium")}>
                    {listing.listingTitle}
                  </td>
                  <td className={cn(td, "text-muted")}>{listing.listingCategory}</td>
                  <td className={cn(td, "text-muted")}>{formatLocation(listing)}</td>
                  <td className={cn(td, "text-muted")}>{listing.listerName}</td>
                  <td className={cn(td, "text-right tabular-nums")}>{formatPrice(listing)}</td>
                  <td className={cn(td, "text-right tabular-nums")}>{number.format(listing.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}
    </Panel>
  );
}

function LatestReports() {
  const query = useQuery({
    queryKey: ["admin", "cases", "scam-reports", "overview"],
    queryFn: ({ signal }) => getCases("scam-reports", { status: "ALL", from: "", to: "", page: 1 }, signal),
    staleTime: 30_000,
  });
  const rows = (query.data?.rows ?? []).slice(0, 8);

  return (
    <Panel title="Latest scam reports" action={<LinkAction href="/admin/reports">Review</LinkAction>}>
      {query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : !query.data ? (
        <Skeleton className="h-64 w-full" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">No scam reports so far.</p>
      ) : (
        <TableFrame>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Lister</th>
                <th className={th}>Listing</th>
                <th className={th}>Reported by</th>
                <th className={th}>Submitted</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-wash/60">
                  <td className={cn(td, "font-medium")}>{row.lister ?? "Unknown"}</td>
                  <td className={cn(td, "max-w-48 truncate text-muted")}>
                    {row.listingTitle ?? ""}
                  </td>
                  <td className={cn(td, "text-muted")}>{row.person ?? "Anonymous"}</td>
                  <td className={cn(td, "text-muted")}>{when(row.submittedAt)}</td>
                  <td className={td}>
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}
    </Panel>
  );
}
