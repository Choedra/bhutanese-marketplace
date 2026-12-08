import type { ListingsResponse } from "@/src/features/listing/types/listing";
import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

async function call(path: string, fallback: string, options: RequestInit = {}): Promise<Response> {
  const response = await apiFetch(`/api/v1/favourites${path}`, { ...options, cache: "no-store" });
  if (!response.ok) throw Object.assign(new Error(await readApiError(response, fallback)), { status: response.status });
  return response;
}

/** Ids of every live listing the member saved. */
export const getSavedIds = async (): Promise<string[]> =>
  (await call("/ids", "Could not load your saved listings.")).json();

/** Saved listings, most recently saved first, in the same shape as search. */
export const getSavedListings = async (page: number, size = 12): Promise<ListingsResponse> =>
  (await call(`?page=${page}&size=${size}`, "Could not load your saved listings.")).json();

export const saveListing = async (listingId: string): Promise<void> => {
  await call(`/${listingId}`, "Could not save this listing.", { method: "POST" });
};

export const unsaveListing = async (listingId: string): Promise<void> => {
  await call(`/${listingId}`, "Could not remove this listing.", { method: "DELETE" });
};
