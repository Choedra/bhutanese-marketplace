import type { Metadata } from "next";
import { getListingById } from "@/src/features/listing/api/getListingById";
import { ListingScreen } from "@/src/market/ListingScreen";
import { assetUrl, formatLocation, formatPrice } from "@/src/market/format";

type Props = { params: Promise<{ id: string }> };

/** Server-side metadata so links shared on WhatsApp show the title, price and first photo. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const listing = await getListingById(id);
    const image = [...(listing.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.imageUrl;
    const ogImage = assetUrl(image);
    const title = `${listing.listingTitle} (${formatPrice(listing)})`;
    const description = `${formatLocation(listing)}. ${listing.description}`.slice(0, 200);
    return {
      title,
      description,
      alternates: { canonical: `/listing/${id}` },
      openGraph: { title: `${title} | Bhutanese Marketplace`, description, type: "website", images: ogImage ? [{ url: ogImage }] : undefined },
      twitter: { card: ogImage ? "summary_large_image" : "summary", title, description, images: ogImage ? [ogImage] : undefined },
    };
  } catch {
    return { title: "Listing" };
  }
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  return <ListingScreen id={id} />;
}
