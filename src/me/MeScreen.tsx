"use client";

import { BarChart3, Smartphone, ClipboardList, ShieldHalf, ChevronRight, History, LogOut, MessageSquare, ShieldAlert, ShieldCheck, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { useMyRestrictions } from "@/src/features/lister-restrictions/hooks/useMyRestrictions";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { ShareProfileButton } from "@/src/listers/ShareProfileButton";
import { assetUrl } from "@/src/market/format";
import { Avatar, Badge, Button } from "@/src/ui";

export function MeScreen() {
  return (
    <RequireAuth>
      <MeHub />
    </RequireAuth>
  );
}

function MeHub() {
  const { user, name, logout } = useSession();
  if (!user) return null;

  const isAdmin = user.roles?.includes("ADMIN");
  const links = [
    ...(isAdmin ? [{ href: "/admin", icon: ShieldHalf, title: "Admin", body: "Reports, appeals, reviews and feedback" }] : []),
    ...(user.accessType === "LISTER"
      ? [{ href: "/me/insights", icon: BarChart3, title: "Insights", body: "Views, vouches, reviews and services done" }, { href: "/me/listings", icon: Store, title: "My listings", body: "Edit, update photos and prices, or delete" }]
      : [{ href: "/me/insights", icon: BarChart3, title: "Insights", body: "Your vouches, services used and reviews" }]),
    { href: "/me/vouches", icon: ShieldCheck, title: "Vouches", body: user.accessType === "LISTER" ? "People who vouch for you" : "Listers you have vouched for" },
    { href: "/me/requests", icon: ClipboardList, title: "Vouch requests", body: user.accessType === "LISTER" ? "Ask people to vouch for you" : "Answer requests, or vouch for a lister" },
    { href: "/me/history", icon: History, title: "Service history", body: user.accessType === "LISTER" ? "Services done, ask for reviews" : "Services done for you, write reviews" },
    ...(user.accessType === "LISTER"
      ? [{ href: "/me/account", icon: ShieldAlert, title: "Account status", body: "Restrictions and appeals" }]
      : []),
    { href: "/me/feedback", icon: MessageSquare, title: "Send feedback", body: "Report a problem or share an idea" },
    { href: "/me/profile", icon: UserRound, title: "Profile and privacy", body: "Photo, bio and what others can see" },
    { href: "/app", icon: Smartphone, title: "Get the app", body: "Add Bhutanese Marketplace to your home screen" },
  ];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={name} src={assetUrl(user.profileImageUrl)} className="h-16 w-16 text-lg" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <div className="mt-1.5">
            <Badge>{isAdmin ? "Admin" : user.accessType === "LISTER" ? "Lister" : "Buyer"}</Badge>
          </div>
        </div>
      </div>

      {user.accessType === "LISTER" && <div className="flex flex-wrap items-center gap-3"><ShareProfileButton id={user.id} name={name}/><Link href={`/listers/${user.id}`} className="text-sm font-semibold underline underline-offset-4">View public profile</Link></div>}

      {user.accessType === "LISTER" && <RestrictionNotice />}

      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
        {links.map((link) => (
          <li key={link.title}>
            <Link href={link.href} className="flex items-center gap-3 p-4 transition-colors hover:bg-wash">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-wash">
                <link.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{link.title}</span>
                <span className="block text-sm text-muted">{link.body}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>

      <Button variant="secondary" block size="lg" onClick={logout}>
        <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
      </Button>
    </div>
  );
}

/** Shown only while the lister's account is restricted, like the old dashboard's red "Account suspended" link. */
function RestrictionNotice() {
  const { data } = useMyRestrictions();
  if (data?.restricted !== true) return null;
  return <RestrictionBanner appealAllowed={data.appealAllowed} appealStatus={data.latestAppealStatus} />;
}

function RestrictionBanner({ appealAllowed, appealStatus }: { appealAllowed: boolean; appealStatus: string | null }) {
  const pending = appealStatus === "PENDING";
  return (
    <Link
      href="/me/account"
      className="flex items-center gap-3 rounded-[var(--radius-card)] border border-danger/25 bg-danger-tint p-4 text-danger transition-colors hover:border-danger/50"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-danger text-white">
        <ShieldAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Your account is restricted</span>
        <span className="block text-sm">
          You can&apos;t post new listings.{" "}
          {pending ? "Your appeal is being reviewed." : appealAllowed ? "See why, and appeal." : "See why."}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}
