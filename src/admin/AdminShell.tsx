"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  MessageSquareText,
  Megaphone,
  Scale,
  Star,
  Sun,
  UserRoundMinus,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Avatar, cn, EmptyState, Wordmark } from "@/src/ui";
import { getOverview, type Overview } from "./api";
import { useAdminTheme } from "./theme";

type NavItem = { href: string; label: string; icon: LucideIcon; count?: keyof Overview };

const NAV: Array<{ heading?: string; items: NavItem[] }> = [
  { items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }, {href:"/admin/users",label:"Users",icon:Users}, { href: "/admin/advertisements", label: "Advertisements", icon: Megaphone }] },
  {
    heading: "Moderation",
    items: [
      { href: "/admin/reports", label: "Scam reports", icon: Flag, count: "pendingScamReportCount" },
      { href: "/admin/withdrawals", label: "Vouch withdrawals", icon: UserRoundMinus, count: "pendingVouchWithdrawalCount" },
      { href: "/admin/appeals", label: "Appeals", icon: Scale, count: "pendingAppealCount" },
      { href: "/admin/reviews", label: "Reviews", icon: Star, count: "pendingReviewCount" },
      { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText, count: "unresolvedFeedbackCount" },
    ],
  },
];

/**
 * Frame for the admin area: a sidebar from `lg` up, and on phones a small bar whose menu button
 * slides the same sidebar out. The admin area is dark by default, with a switch to light
 * (see `data-admin-theme` in globals.css). Signed-out visitors go to sign in; members who aren't admins see a notice.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { theme } = useAdminTheme();
  return (
    <div data-admin-theme={theme} className="min-h-dvh bg-background text-ink">
      <RequireAuth>
        <AdminGate>{children}</AdminGate>
      </RequireAuth>
    </div>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const isAdmin = Boolean(user?.roles?.includes("ADMIN"));
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: getOverview, enabled: isAdmin, staleTime: 30_000 });
  const pathname = usePathname();
  // The phone menu remembers the page it was opened on, so it closes by itself after navigating.
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const menuOpen = menuPage === pathname;

  if (!user) return null;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md p-6 pt-16">
        <EmptyState title="Admins only" body="This area is for administrators." />
      </div>
    );
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-sidebar lg:flex">
        <SidebarContent pathname={pathname} overview={overview.data} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-sidebar/95 px-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMenuPage(pathname)}
          className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink"
          aria-label="Open admin menu"
          aria-expanded={menuOpen}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="flex-1 font-semibold">Admin</span>
        <ThemeToggle />
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close admin menu" onClick={() => setMenuPage(null)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-sidebar shadow-xl">
            <button
              type="button"
              onClick={() => setMenuPage(null)}
              className="absolute right-2 top-3 grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink"
              aria-label="Close admin menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <SidebarContent pathname={pathname} overview={overview.data} />
          </div>
        </div>
      )}

      <main id="main" tabIndex={-1} className="outline-none lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-8 lg:pt-10">{children}</div>
      </main>
    </>
  );
}

function SidebarContent({ pathname, overview }: { pathname: string; overview?: Overview }) {
  const { name, logout } = useSession();
  return (
    <>
      <div className="px-6 pb-2 pt-6">
        <Link href="/admin" className="inline-flex min-h-11 items-center">
          <Wordmark className="h-9" />
        </Link>
        <p className="text-xs font-medium uppercase tracking-wider text-faint">Admin</p>
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {NAV.map((group, index) => (
          <div key={group.heading ?? index} className="space-y-1">
            {group.heading && <p className="px-3 pb-1 text-xs font-medium text-faint">{group.heading}</p>}
            {group.items.map((item) => {
              const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              const count = item.count ? overview?.[item.count] : undefined;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                    active ? "bg-wash text-ink" : "text-muted hover:bg-wash/60 hover:text-ink",
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {typeof count === "number" && count > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                      {count}
                      <span className="sr-only"> waiting</span>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-line p-3">
        <button
          type="button"
          onClick={logout}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-wash/60 hover:text-ink"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
        </button>
        <div className="flex items-center gap-3 py-1 pl-3">
          <Avatar name={name || "Admin"} className="h-8 w-8 text-xs" />
          <span className="flex-1 truncate text-sm font-medium">{name}</span>
          <ThemeToggle />
        </div>
      </div>
    </>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useAdminTheme();
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink"
      aria-label={label}
      title={label}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
