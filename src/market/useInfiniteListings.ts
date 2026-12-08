import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { searchListings } from "@/src/features/listing/api/searchListings";
import type { SearchListingsParams } from "@/src/features/listing/types/listing";

/** Paged search results for "Show more" buttons. */
export function useInfiniteListings(params: Omit<SearchListingsParams, "page" | "size">, size = 12) {
  return useInfiniteQuery({
    queryKey: ["market", "listings", params, size],
    queryFn: ({ pageParam }) => searchListings({ ...params, page: pageParam, size }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.currentPage + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}
