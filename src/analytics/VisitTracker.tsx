"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The live site's own domains. Previews, Vercel addresses and localhost are not counted. */
const COUNTED_HOSTS = ["www.bhutanesemarketplace.au", "bhutanesemarketplace.au"];

/**
 * Counts one anonymous visit per browser per day for the admin dashboard. Same storage keys as
 * the previous site, so returning visitors are not counted twice when the new site goes live.
 */
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!COUNTED_HOSTS.includes(window.location.hostname)) return;
    try {
      let id = localStorage.getItem("marketplace-visitor");
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem("marketplace-visitor", id);
      }
      const day = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem("marketplace-visit-day") === day) return;
      void fetch("/api/v1/public/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: id }),
        keepalive: true,
        credentials: "omit",
      })
        .then((response) => {
          if (response.ok) localStorage.setItem("marketplace-visit-day", day);
        })
        .catch(() => {});
    } catch {
      // Analytics must never get in the way of browsing.
    }
  }, [pathname]);
  return null;
}
