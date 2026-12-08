"use client";

import { Heart } from "lucide-react";
import { ListingCard, ListingGrid, ListingGridSkeleton } from "@/src/market/ListingCard";
import { RequireAuth } from "@/src/session/RequireAuth";
import { Alert, Button, ButtonLink, EmptyState } from "@/src/ui";
import { useSavedListings } from "./useFavourites";

export function SavedScreen() {
  return (
    <RequireAuth>
      <SavedList />
    </RequireAuth>
  );
}

function SavedList() {
  const query = useSavedListings();
  const listings = query.data?.pages.flatMap((page) => page.listings) ?? [];
  const total = query.data?.pages[0]?.totalElements ?? 0;

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Saved</h1>
        <p className="text-sm text-muted">
          {query.isSuccess && total > 0
            ? `${total} ${total === 1 ? "listing" : "listings"} you saved. Paused or removed listings are hidden.`
            : "Tap the heart on any listing to keep it here."}
        </p>
      </div>

      {query.isPending ? (
        <ListingGridSkeleton count={4} />
      ) : query.isError ? (
        <div className="space-y-3">
          <Alert tone="error">{query.error.message}</Alert>
          <Button variant="secondary" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" aria-hidden="true" />}
          title="Nothing saved yet"
          body="When you find a listing you like, tap the heart to save it for later."
          action={<ButtonLink href="/search">Browse listings</ButtonLink>}
        />
      ) : (
        <>
          <ListingGrid>
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </ListingGrid>
          {query.hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" size="lg" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                {query.isFetchingNextPage ? "Loading" : "Show more"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
