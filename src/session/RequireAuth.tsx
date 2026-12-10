"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Skeleton } from "@/src/ui";
import { useSession } from "./useSession";

/** Sends signed-out visitors to /sign-in and brings them back here afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, signedIn } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Keep the query too, so links such as /me/history?reviewRequest=… survive signing in.
    if (ready && !signedIn) router.replace(`/sign-in?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [ready, signedIn, router, pathname]);

  if (!ready || !signedIn) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return <>{children}</>;
}
