"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/src/session/useSession";
import { getSavedIds, getSavedListings, saveListing, unsaveListing } from "./api";

const IDS_KEY = ["favourites", "ids"] as const;
const LIST_KEY = ["favourites", "list"] as const;

/** Which listings the signed-in member has saved. Empty when signed out. */
export function useSavedIds() {
  const { signedIn } = useSession();
  const query = useQuery({
    queryKey: IDS_KEY,
    queryFn: getSavedIds,
    enabled: signedIn,
    staleTime: 5 * 60_000,
  });
  return { saved: new Set(signedIn ? (query.data ?? []) : []), ready: !signedIn || query.isSuccess };
}

/** Saved listings, newest first, for "Show more" paging. */
export function useSavedListings() {
  return useInfiniteQuery({
    queryKey: LIST_KEY,
    queryFn: ({ pageParam }) => getSavedListings(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.currentPage + 1 : undefined),
  });
}

/**
 * Save or remove a listing. The heart changes at once; if the server says no, it changes back.
 * The Saved list is only marked stale, not refetched, so a listing removed there stays on screen
 * (with an empty heart) until the next visit, and one tap brings it back.
 */
export function useToggleFavourite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ listingId, save }: { listingId: string; save: boolean }) =>
      save ? saveListing(listingId) : unsaveListing(listingId),
    onMutate: async ({ listingId, save }) => {
      await queryClient.cancelQueries({ queryKey: IDS_KEY });
      const previous = queryClient.getQueryData<string[]>(IDS_KEY);
      queryClient.setQueryData<string[]>(IDS_KEY, (ids = []) =>
        save ? [...ids.filter((id) => id !== listingId), listingId] : ids.filter((id) => id !== listingId),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(IDS_KEY, context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: IDS_KEY });
      queryClient.invalidateQueries({ queryKey: LIST_KEY, refetchType: "none" });
    },
  });
}
