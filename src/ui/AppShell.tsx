"use client";

import {
  Heart,
  House,
  LogIn,
  Plus,
  Search,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/src/session/useSession";
import { cn } from "./cn";
import { Wordmark } from "./Wordmark";

type Tab = { href: string; label: string; icon: LucideIcon; primary?: boolean };

const HOME: Tab = { href: "/", label: "Home", icon: House };
const SEARCH: Tab = { href: "/search", label: "Search", icon: Search };

/** Members get the whole app. */
const MEMBER_TABS: Tab[] = [
  HOME,
  SEARCH,
  { href: "/post", label: "Post", icon: Plus, primary: true },
  { href: "/saved", label: "Saved", icon: Heart },
  { href: "/me", label: "Me", icon: UserRound },
];

/** Visitors only get what works without an account, plus a way in. */
const VISITOR_TABS: Tab[] = [
  HOME,
  SEARCH,
  { href: "/sign-in", label: "Sign in", icon: LogIn },
];

/**
 * The tabs for whoever is here. Empty until the saved session has loaded, so members never see
 * the visitor tabs flash first (the server can't know who is signed in).
 */
function useTabs(): Tab[] {
  const { ready, signedIn } = useSession();
  if (!ready) return [];
  return signedIn ? MEMBER_TABS : VISITOR_TABS;
}

/** Sign in brings visitors back to the page they were on. */
function linkFor(tab: Tab, pathname: string) {
  if (tab.href !== "/sign-in" || pathname === "/" || pathname === "/sign-in") return tab.href;
  return `/sign-in?next=${encodeURIComponent(pathname)}`;
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Sign in and sign up when signed out, nothing until the saved session has loaded (avoids a flash).
 * On phones the tab bar already has Sign in, so the header only offers Sign up.
 */
function AuthActions({ signUpOnly }: { signUpOnly?: boolean }) {
  const { ready, signedIn } = useSession();
  if (!ready || signedIn) return null;
  return (
    <div className="flex items-center gap-1">
      {!signUpOnly && (
        <Link
          href="/sign-in"
          className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-wash hover:text-ink"
        >
          Sign in
        </Link>
      )}
      <Link
        href="/sign-up"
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
  const tabs = useTabs();
  const router = useRouter();
  const { user, signedIn } = useSession();
  // Admins only use the admin dashboard: any marketplace page sends them there.
  const isAdmin = signedIn && Boolean(user?.roles?.includes("ADMIN"));
  useEffect(() => {
    if (isAdmin) router.replace("/admin");
  }, [isAdmin, router]);

  if (isAdmin) return null;

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/80 px-4 backdrop-blur-md lg:hidden">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight"
        >
          <Wordmark className="text-[15px] sm:text-base" />
        </Link>
        <AuthActions signUpOnly />
      </header>

      <header className="sticky top-0 z-30 hidden border-b border-line bg-white/80 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight"
          >
            <Wordmark className="text-[15px] sm:text-base" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-1">
            {tabs
              // Desktop visitors already have Sign in beside Sign up.
              .filter((tab) => tab.href !== "/sign-in")
              .map((tab) => {
                const active = isActive(pathname, tab.href);
                return (
                  <Link
                    key={tab.href}
                    href={linkFor(tab, pathname)}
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

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto outline-none w-full max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-8 lg:pb-12 lg:pt-8"
      >
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul
          className={cn(
            "mx-auto grid h-16 max-w-xl",
            tabs.length === 3 ? "grid-cols-3" : "grid-cols-5",
          )}
        >
          {tabs.map((tab) => {
            const active = isActive(pathname, tab.href);
            return (
              <li key={tab.href}>
                <Link
                  href={linkFor(tab, pathname)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-[color,transform] duration-150 active:scale-90",
                    active ? "text-ink" : "text-faint",
                  )}
                >
                  {tab.primary ? (
                    <span className="grid h-9 w-12 place-items-center rounded-xl bg-primary text-white">
                      <tab.icon
                        className="h-5 w-5"
                        strokeWidth={2.6}
                        aria-hidden="true"
                      />
                    </span>
                  ) : (
                    <tab.icon
                      className="h-5 w-5"
                      strokeWidth={active ? 2.5 : 2}
                      aria-hidden="true"
                    />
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
