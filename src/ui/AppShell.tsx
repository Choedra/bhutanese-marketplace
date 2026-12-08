"use client";

import { ClipboardList, House, Plus, Search, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSession } from "@/src/session/useSession";
import { cn } from "./cn";
import { Wordmark } from "./Wordmark";

type Tab = { href: string; label: string; icon: LucideIcon; primary?: boolean };

// "Saved" replaces "Requests" once the favourites endpoint exists (see docs/frontend-rebuild-plan.md, B3).
const TABS: Tab[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/search", label: "Search", icon: Search },
  { href: "/post", label: "Post", icon: Plus, primary: true },
  { href: "/me/requests", label: "Requests", icon: ClipboardList },
  { href: "/me", label: "Me", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  // "/me" must not stay active on "/me/requests", which has its own tab.
  if (href === "/me") return pathname === "/me" || (pathname.startsWith("/me/") && !pathname.startsWith("/me/requests"));
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Sign in and sign up when signed out, nothing until the saved session has loaded (avoids a flash). */
function AuthActions() {
  const { ready, signedIn } = useSession();
  if (!ready || signedIn) return null;
  return (
    <div className="flex items-center gap-1">
      <Link
        href="/login"
        className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-wash hover:text-ink"
      >
        Sign in
      </Link>
      <Link
        href="/signup"
        className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-line-strong bg-white px-3 text-sm font-medium hover:bg-wash"
      >
        Sign up
      </Link>
    </div>
  );
}

/**
 * Page frame for the new app: a bottom tab bar on phones and a top header from `lg` up.
 * Content sits in a centred column that widens with the screen.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/80 px-4 backdrop-blur-md lg:hidden">
        <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight">
          <Wordmark className="text-[15px] sm:text-base" />
        </Link>
        <AuthActions />
      </header>

      <header className="sticky top-0 z-30 hidden border-b border-line bg-white/80 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-8">
          <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight">
            <Wordmark className="text-[15px] sm:text-base" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-1">
            {TABS.map((tab) => {
              const active = isActive(pathname, tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors",
                    tab.primary
                      ? "bg-primary text-white hover:bg-primary/85"
                      : active
                        ? "bg-wash text-ink"
                        : "text-muted hover:bg-wash hover:text-ink",
                  )}
                >
                  <tab.icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </Link>
              );
            })}
          </nav>
          <AuthActions />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto outline-none w-full max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-8 lg:pb-12 lg:pt-8">
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((tab) => {
            const active = isActive(pathname, tab.href);
            return (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                    active ? "text-ink" : "text-faint",
                  )}
                >
                  {tab.primary ? (
                    <span className="grid h-9 w-12 place-items-center rounded-xl bg-primary text-white">
                      <tab.icon className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
                    </span>
                  ) : (
                    <tab.icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                  )}
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
