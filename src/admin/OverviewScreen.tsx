"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Alert, Skeleton } from "@/src/ui";
import { AdminPage } from "./AdminPage";
import { getOverview } from "./api";

export function OverviewScreen() {
  return (
    <AdminPage title="Admin overview" description="What needs attention, and how the community is growing.">
      <Overview />
    </AdminPage>
  );
}

function Overview() {
  const query = useQuery({ queryKey: ["admin-overview"], queryFn: getOverview, staleTime: 30_000 });
  if (query.isLoading) return <Skeleton className="h-64 w-full" />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const d = query.data;
  if (!d) return null;

  const todo = [
    { href: "/admin/reports", label: "Scam reports", value: d.pendingScamReportCount },
    { href: "/admin/withdrawals", label: "Vouch withdrawals", value: d.pendingVouchWithdrawalCount },
    { href: "/admin/appeals", label: "Appeals", value: d.pendingAppealCount },
    { href: "/admin/reviews", label: "Reviews to approve", value: d.pendingReviewCount },
    { href: "/admin/feedback", label: "Unresolved feedback", value: d.unresolvedFeedbackCount },
  ];
  const stats = [
    { label: "Members", value: d.totalUsers },
    { label: "Active members", value: d.activeUsers },
    { label: "New this week", value: d.newUsersLast7Days },
    { label: "Listings", value: d.totalListings },
    { label: "Active listings", value: d.activeListings },
    { label: "New listings, 7 days", value: d.newListingsLast7Days },
  ];

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Needs attention</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {todo.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="flex min-h-14 items-center justify-between gap-3 px-4 hover:bg-wash">
                <span>{item.label}</span>
                <span className={item.value > 0 ? "rounded-full bg-ink px-2.5 py-0.5 text-sm font-semibold text-white" : "text-sm text-faint"}>{item.value}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Community</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse justify-end rounded-[var(--radius-card)] border border-line bg-white p-4">
              <dd className="text-2xl font-semibold tracking-tight">{stat.value}</dd>
              <dt className="mt-0.5 text-xs text-muted">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
