import { API_URL } from "@/src/lib/api/client";
import type { ListingDetails, ListingSearchResult } from "@/src/features/listing/types/listing";

type Priced = Pick<ListingSearchResult, "pricingType" | "rateAmount" | "currencyCode">;

/** "Free", "$120" or "$39.87". Falls back to "Ask for price" when no rate is set. */
export function formatPrice(listing: Priced): string {
  if (listing.pricingType === "FREE") return "Free";
  if (listing.rateAmount == null) return "Ask for price";
  try {
    return new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency: listing.currencyCode || "AUD",
      minimumFractionDigits: Number.isInteger(listing.rateAmount) ? 0 : 2,
    }).format(listing.rateAmount);
  } catch {
    return `$${listing.rateAmount}`;
  }
}

/** The API returns image paths like "/api/v1/listings/images/123"; they need the backend address in front. */
export function assetUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  return /^https?:/.test(url) ? url : `${API_URL ?? ""}${url}`;
}

export function formatLocation(listing: { suburb?: string; state?: string }): string {
  return [listing.suburb, listing.state].filter(Boolean).join(", ");
}

/**
 * Stands in for the lister's WhatsApp link in pages the server renders: it says the lister can be
 * contacted, without putting their number in the HTML. Signed-in members fetch the real link.
 */
export const MEMBERS_ONLY_WHATSAPP = "https://wa.me/";

export function whatsAppUrl(listing: ListingDetails, origin: string): string | null {
  if (!listing.lister.whatsappLink) return null;
  try {
    const url = new URL(listing.lister.whatsappLink);
    const link = new URL(`/listing/${encodeURIComponent(listing.id)}`, origin).toString();
    url.searchParams.set(
      "text",
      `Hi! I saw "${listing.listingTitle}" on Bhutanese Marketplace. Is it still available?\n\n${link}`,
    );
    return url.toString();
  } catch {
    return null;
  }
}
