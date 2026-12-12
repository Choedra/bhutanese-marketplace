import type { NextConfig } from "next";

/**
 * Local development: set BACKEND_ORIGIN (and leave NEXT_PUBLIC_BACKEND_URL empty) in .env.local
 * to send /api/* through this server. The browser then sees one origin, so the backend's
 * CORS allow-list does not matter. In production, point NEXT_PUBLIC_BACKEND_URL at the real API.
 */
const backendOrigin = process.env.BACKEND_ORIGIN;
const publicBackend = process.env.NEXT_PUBLIC_BACKEND_URL;

const nextConfig: NextConfig = {
  // Development only: let phones on the same Wi-Fi open the dev server by its network address
  // (e.g. http://192.168.1.20:3001). Next.js blocks its dev scripts for any other address, so the
  // page would show but never load data. Home and office networks use these private ranges.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  // Listing photos are resized by Next.js (next/image), so cards download small copies.
  // Only public listing and advertisement photo endpoints may be resized.
  images: {
    localPatterns: [{ pathname: "/api/v1/listings/images/**", search: "" }, {pathname: "/api/v1/public/advertisements/images/**", search: ""}],
    remotePatterns: publicBackend ? [new URL(`${publicBackend.replace(/\/$/, "")}/api/v1/listings/images/**`), new URL(`${publicBackend.replace(/\/$/, "")}/api/v1/public/advertisements/images/**`)] : [],
  },
  // Addresses from the previous site, which live on the same domain: bookmarks, search results
  // and links in emails the backend has already sent (password reset, vouch invitations, review
  // requests, vouch appeals). Query strings such as ?token= are passed on unchanged.
  // Temporary (307) for now; switch to permanent once the new site has settled.
  async redirects() {
    const to = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      // Sign-in links: the old site used ?redirect=, this one uses ?next=.
      {
        source: "/auth/login",
        has: [{ type: "query" as const, key: "redirect", value: "(?<target>.*)" }],
        destination: "/sign-in?next=:target",
        permanent: false,
      },
      to("/auth/login", "/sign-in"),
      to("/auth/signup", "/sign-up"),
      // This site's own earlier addresses.
      to("/login", "/sign-in"),
      to("/signup", "/sign-up"),
      to("/auth/forgot-password", "/forgot"),
      to("/forgot-password", "/forgot"),
      to("/auth/reset-password", "/reset"),
      to("/auth/vouch-recovery", "/vouch-recovery"),
      to("/auth/vouch-appeal", "/vouch-appeal"),
      to("/home", "/"),
      to("/kit", "/"),
      to("/services", "/search"),
      to("/services/:id", "/listing/:id"),
      to("/dashboard", "/me"),

      to("/admin-dashboard", "/admin"),
      to("/admin-dashboard/scam-reports", "/admin/reports"),
      to("/admin-dashboard/vouch-withdrawals", "/admin/withdrawals"),
      to("/admin-dashboard/appeals", "/admin/appeals"),
      to("/admin-dashboard/reviews", "/admin/reviews"),
      to("/admin-dashboard/feedback", "/admin/feedback"),
      to("/admin-dashboard/:path*", "/admin"),

      // Review request emails link here with ?review=true: reviews are written from service history.
      {
        source: "/buyer-dashboard/services/:id",
        has: [{ type: "query" as const, key: "review" }],
        destination: "/me/history",
        permanent: false,
      },
      to("/buyer-dashboard/services/:id", "/listing/:id"),
      to("/buyer-dashboard/services", "/search"),
      to("/buyer-dashboard/service-availed-history", "/me/history"),
      to("/lister-dashboard/service-availed-history", "/me/history"),
      to("/lister-dashboard/listings/new", "/post"),
      to("/lister-dashboard/listings", "/me/listings"),
      to("/lister-dashboard/insights", "/me/insights"),
      to("/lister-dashboard/account-suspended", "/me/account"),
      to("/:role(buyer|lister)-dashboard/requests", "/me/requests"),
      to("/:role(buyer|lister)-dashboard/vouches", "/me/vouches"),
      to("/:role(buyer|lister)-dashboard/feedback", "/me/feedback"),
      to("/:role(buyer|lister)-dashboard/:page(profile|settings)", "/me/profile"),
      to("/:role(buyer|lister)-dashboard/:path*", "/me"),
    ];
  },
  async rewrites() {
    if (!backendOrigin) return [];
    return [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }];
  },
};

export default nextConfig;
