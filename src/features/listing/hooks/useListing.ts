import { useQuery } from "@tanstack/react-query";

import { getListingById } from "../api/getListingById";
import type { ListingDetails } from "../types/listing";

/**
 * One listing. `initial` is the copy the server already loaded for the page: it is used as is,
 * without fetching again, because every fetch of a listing counts as a view.
 */
export function useListing(listingId: string, initial?: ListingDetails) {
  return useQuery({
    queryKey: ["listing", listingId],
    queryFn: () => getListingById(listingId),
    enabled: Boolean(listingId),
    initialData: initial,
    staleTime: initial ? Infinity : 0,
  });
}
