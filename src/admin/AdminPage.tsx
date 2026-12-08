"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { cn, EmptyState } from "@/src/ui";
import { getOverview, type Overview } from "./api";

const SECTIONS: Array<{ href: string; label: string; count?: keyof Overview }> = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/reports", label: "Reports", count: "pendingScamReportCount" },
  { href: "/admin/withdrawals", label: "Withdrawals", count: "pendingVouchWithdrawalCount" },
  { href: "/admin/appeals", label: "Appeals", count: "pendingAppealCount" },
  { href: "/admin/reviews", label: "Reviews", count: "pendingReviewCount" },
  { href: "/admin/feedback", label: "Feedback", count: "unresolvedFeedbackCount" },
];

/** Frame for every admin screen: sign-in and admin-role check, a scrolling section bar, and a title. */
export function AdminPage({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <RequireAuth>
      <Gate title={title} description={description}>
        {children}
      </Gate>
    </RequireAuth>
  );
}

function Gate({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const isAdmin = Boolean(user?.roles?.includes("ADMIN"));
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: getOverview, enabled: isAdmin, staleTime: 30_000 });

  if (!user) return null;
  if (!isAdmin) {
    return <EmptyState title="Admins only" body="This area is for administrators." />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav aria-label="Admin sections" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {SECTIONS.map((section) => {
          const active = pathname === section.href;
          const count = section.count ? overview.data?.[section.count] : undefined;
          return (
            <Link
              key={section.href}
              href={section.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-wash",
              )}
            >
              {section.label}
              {typeof count === "number" && count > 0 && (
                <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-white/20" : "bg-wash")}>{count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
