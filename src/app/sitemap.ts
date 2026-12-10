import type { MetadataRoute } from "next";
import { SITE_URL } from "@/src/lib/siteUrl";

// Rebuilt at most once a day, so new listings reach search engines without a deploy.
export const revalidate = 86400;

const API = (process.env.BACKEND_ORIGIN || process.env.NEXT_PUBLIC_BACKEND_URL || "https://api.bhutanesemarketplace.au").replace(/\/$/, "");

type Page = { listings: { id: string }[]; hasNext: boolean };

async function listingIds(): Promise<string[]> {
  const ids: string[] = [];
  try {
    for (let page = 1; page <= 40; page++) {
      const res = await fetch(`${API}/api/v1/listings/search?page=${page}&size=50`, { next: { revalidate } });
      if (!res.ok) break;
      const data = (await res.json()) as Page;
      ids.push(...data.listings.map((listing) => listing.id));
      if (!data.hasNext) break;
    }
  } catch {
    // The backend is down: publish the fixed pages rather than failing.
  }
  return ids;
}

/** Every public page, including each listing, for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/search`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/sign-up`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/app`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
  const listings = (await listingIds()).map((id) => ({
    url: `${SITE_URL}/listing/${id}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  return [...fixed, ...listings];
}
