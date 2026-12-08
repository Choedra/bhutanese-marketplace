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
  // Only the listing photo endpoint may be resized, and without query strings.
  images: {
    localPatterns: [{ pathname: "/api/v1/listings/images/**", search: "" }],
    remotePatterns: publicBackend ? [new URL(`${publicBackend.replace(/\/$/, "")}/api/v1/listings/images/**`)] : [],
  },
  async rewrites() {
    if (!backendOrigin) return [];
    return [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }];
  },
};

export default nextConfig;
