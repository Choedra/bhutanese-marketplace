import { NextResponse, type NextRequest } from "next/server";

/**
 * API requests reach the backend through this site (see the rewrite in next.config.ts).
 * Browsers add an `Origin` header to POST, PUT and DELETE requests, and the backend's CORS
 * check rejects any origin not on its list, such as a new Vercel address, with 403.
 * Forwarded server to server, the request needs no CORS check, so drop the header here.
 *
 * The backend authenticates with a bearer token, not cookies, so this opens no CSRF hole.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("origin");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/api/:path*",
};
