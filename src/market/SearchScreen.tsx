"use client";

import { SearchX, SlidersHorizontal } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  LISTING_CATEGORIES,
  LISTING_STATES,
  isListingCategory,
  isListingState,
} from "@/src/features/listing/constants/categories";
import { Button, ButtonLink, Chip, ChipRow, EmptyState, Sheet } from "@/src/ui";
import { ListingCard, ListingGrid, ListingGridSkeleton } from "./ListingCard";
import { SearchBar } from "./SearchBar";
import { useInfiniteListings } from "./useInfiniteListings";

/** All filters live in the URL so results can be shared and the back button works. */
export function SearchScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const q = params.get("q")?.trim() ?? "";
  const categoryParam = params.get("category");
  const stateParam = params.get("state");
  const category = isListingCategory(categoryParam) ? categoryParam : undefined;
  const state = isListingState(stateParam) ? stateParam : undefined;

  const [sheetOpen, setSheetOpen] = useState(false);

  function update(next: Record<string, string | undefined>) {
    const merged = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) merged.set(key, value);
      else merged.delete(key);
    }
    const qs = merged.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const query = useInfiniteListings({ q: q || undefined, category, state });
  const listings = query.data?.pages.flatMap((page) => page.listings) ?? [];
  const total = query.data?.pages[0]?.totalElements ?? 0;
  const activeFilters = Number(Boolean(category)) + Number(Boolean(state));

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {q ? `Results for "${q}"` : category ?? "Browse listings"}
        </h1>
        {/* key remounts the field when the URL query changes, e.g. from a category link */}
        <SearchBar key={q} initialQuery={q} />
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setSheetOpen(true)} className="shrink-0">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </Button>
          <ChipRow label="Categories">
            <Chip selected={!category} onClick={() => update({ category: undefined })}>
              All
            </Chip>
            {LISTING_CATEGORIES.map((name) => (
              <Chip key={name} selected={category === name} onClick={() => update({ category: name })}>
                {name}
              </Chip>
            ))}
          </ChipRow>
        </div>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {query.isLoading ? "Loading" : `${total} ${total === 1 ? "listing" : "listings"}`}
        {state ? ` in ${state}` : ""}
      </p>

      {query.isLoading ? (
        <ListingGridSkeleton />
      ) : query.isError ? (
        <EmptyState
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Could not load listings"
          body="Check your connection and try again."
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Nothing matches yet"
          body="Try a different word, or clear the filters."
          action={
            activeFilters > 0 || q ? (
              <ButtonLink href="/search">Clear search</ButtonLink>
            ) : (
              <ButtonLink href="/post">Post a listing</ButtonLink>
            )
          }
        />
      ) : (
        <>
          <h2 className="sr-only">Listings</h2>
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

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Filters">
        <div className="space-y-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">State</span>
            <select
              value={state ?? ""}
              onChange={(event) => update({ state: event.target.value || undefined })}
              className="h-12 w-full rounded-xl border border-line-strong bg-white px-3 text-base outline-none focus:border-ink sm:text-sm"
            >
              <option value="">All states</option>
              {LISTING_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              block
              onClick={() => {
                update({ state: undefined, category: undefined });
                setSheetOpen(false);
              }}
            >
              Clear all
            </Button>
            <Button block onClick={() => setSheetOpen(false)}>
              Show {total} {total === 1 ? "result" : "results"}
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
