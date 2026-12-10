import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ListingDetails } from "@/src/features/listing/types/listing";
import { ListingScreen } from "@/src/market/ListingScreen";
import { assetUrl, formatLocation, formatPrice } from "@/src/market/format";
import { loadListing, withoutContact } from "@/src/market/listingServer";
import { SITE_URL } from "@/src/lib/siteUrl";

type Props = { params: Promise<{ id: string }> };

/** Server-side metadata so links shared on WhatsApp show the title, price and first photo. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const loaded = await loadListing(id);
  if (!("listing" in loaded)) return { title: "Listing" };
  const { listing } = loaded;
  const ogImage = assetUrl(photos(listing)[0]);
  const title = `${listing.listingTitle} (${formatPrice(listing)})`;
  const description = `${formatLocation(listing)}. ${listing.description}`.slice(0, 200);
  return {
    title,
    description,
    alternates: { canonical: `/listing/${id}` },
    openGraph: { title: `${title} | Bhutanese Marketplace`, description, type: "website", images: ogImage ? [{ url: ogImage }] : undefined },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title, description, images: ogImage ? [ogImage] : undefined },
  };
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const loaded = await loadListing(id);
  if ("missing" in loaded) notFound();
  // The backend is unreachable: let the browser try again rather than show an error page.
  if ("failed" in loaded) return <ListingScreen id={id} />;

  const data = structuredData(loaded.listing);
  return (
    <>
      {data && (
        <script
          type="application/ld+json"
          // "<" is escaped so text in a listing can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
        />
      )}
      <ListingScreen id={id} initial={withoutContact(loaded.listing)} />
    </>
  );
}

function photos(listing: ListingDetails): string[] {
  return [...(listing.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((image) => image.imageUrl);
}

/**
 * Details Google can show in search results: price, area and star rating.
 * See https://developers.google.com/search/docs/appearance/structured-data/product-snippet
 */
function structuredData(listing: ListingDetails) {
  const url = `${SITE_URL}/listing/${listing.id}`;
  const area = [listing.suburb, listing.state].filter(Boolean).join(", ");
  const price = listing.pricingType === "FREE" ? 0 : listing.rateAmount;
  const reviews = (listing.reviews ?? []).filter((review) => review.rating);

  const offers =
    price == null
      ? undefined
      : {
          "@type": "Offer",
          url,
          price,
          priceCurrency: listing.currencyCode || "AUD",
          availability: "https://schema.org/InStock",
          areaServed: area ? { "@type": "Place", name: area } : undefined,
          seller: { "@type": "Person", name: listing.lister.name },
        };
  const aggregateRating =
    listing.totalReviewer > 0 && listing.averageRating > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(listing.averageRating.toFixed(1)),
          reviewCount: listing.totalReviewer,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined;
  // Google ignores a product with no price, rating or review.
  if (!offers && !aggregateRating && reviews.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.listingTitle,
    description: listing.description,
    category: listing.listingCategory,
    url,
    image: photos(listing).map((path) => (/^https?:/.test(path) ? path : `${SITE_URL}${path}`)),
    offers,
    aggregateRating,
    review: reviews.length === 0 ? undefined : reviews.slice(0, 5).map((review) => ({
      "@type": "Review",
      reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
      author: { "@type": "Person", name: review.reviewerName || "Member" },
      reviewBody: review.comment || undefined,
      datePublished: review.createdAt ? review.createdAt.slice(0, 10) : undefined,
    })),
  };
}
