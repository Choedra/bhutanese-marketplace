import type { Metadata } from "next";
import { HomeScreen } from "@/src/market/HomeScreen";
import { SITE_URL } from "@/src/lib/siteUrl";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Tells Google the site's name, so results show "Bhutanese Marketplace" rather than the domain.
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Bhutanese Marketplace",
  alternateName: ["bhutanesemarketplace.au", "Bhutanese Marketplace Australia"],
  url: `${SITE_URL}/`,
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <HomeScreen />
    </>
  );
}
