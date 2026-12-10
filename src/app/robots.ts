import type { MetadataRoute } from "next";
import { SITE_URL } from "@/src/lib/siteUrl";

/** Lets search engines crawl the public pages and points them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in and one-off pages: nothing useful for search results.
      // /api/ stays crawlable: pages load their listings from it, and Google must see them.
      disallow: ["/admin", "/me", "/post", "/saved", "/reset", "/vouch-appeal", "/vouch-recovery", "/offline"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
