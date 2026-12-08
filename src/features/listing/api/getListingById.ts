import type { ListingDetails } from "../types/listing";
import { publicFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

export async function getListingById(
  listingId: string,
): Promise<ListingDetails> {
  const res = await publicFetch(`/api/v1/listings/${listingId}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const error = new Error(await readApiError(res, "Failed to fetch listing"));
    Object.assign(error, { status: res.status });
    throw error;
  }

  return res.json();
}
