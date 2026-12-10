import { cache } from "react";
import { getListingById } from "@/src/features/listing/api/getListingById";
import type { ListingDetails } from "@/src/features/listing/types/listing";
import { MEMBERS_ONLY_WHATSAPP } from "./format";

export type LoadedListing = { listing: ListingDetails } | { missing: true } | { failed: true };

/**
 * The listing for a server-rendered page. Cached per request, so the page and its metadata share
 * one fetch (each fetch counts as a view).
 */
export const loadListing = cache(async (id: string): Promise<LoadedListing> => {
  try {
    return { listing: await getListingById(id) };
  } catch (error) {
    const status = (error as { status?: number }).status;
    return status === 404 || status === 400 ? { missing: true } : { failed: true };
  }
});

/**
 * The listing without the lister's contact details. Whatever the server hands to the page ends up
 * in the HTML, where scrapers would collect them; the app only shows them to signed-in members, who fetch the full listing.
 */
export function withoutContact(listing: ListingDetails): ListingDetails {
  return {
    ...listing,
    lister: {
      ...listing.lister,
      email: null,
      emailLink: null,
      phoneNumber: null,
      // Kept as a placeholder, so signed-out visitors still see "Message on WhatsApp" (and sign in).
      whatsappLink: listing.lister.whatsappLink ? MEMBERS_ONLY_WHATSAPP : null,
    },
  };
}
