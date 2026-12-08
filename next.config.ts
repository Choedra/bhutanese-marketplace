import type { NextConfig } from "next";

/**
 * Local development: set BACKEND_ORIGIN (and leave NEXT_PUBLIC_BACKEND_URL empty) in .env.local
 * to send /api/* through this server. The browser then sees one origin, so the backend's
 * CORS allow-list does not matter. In production, point NEXT_PUBLIC_BACKEND_URL at the real API.
 */
const backendOrigin = process.env.BACKEND_ORIGIN;

const nextConfig: NextConfig = {
  async rewrites() {
    if (!backendOrigin) return [];
    return [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }];
  },
};

export default nextConfig;
