"use client";

import { ArrowRight, SearchX } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META, LISTING_CATEGORIES } from "@/src/features/listing/constants/categories";
import { useSearchListings } from "@/src/features/listing/hooks/useSearchListings";
import { ButtonLink, Chip, ChipRow, EmptyState } from "@/src/ui";
import { ListingCard, ListingGrid, ListingGridSkeleton } from "./ListingCard";
import { SearchBar } from "./SearchBar";

export function HomeScreen() {
  const latest = useSearchListings({ page: 1, size: 8 });
  const listings = latest.data?.listings ?? [];

  return (
    <div className="space-y-10 sm:space-y-12">
      <section className="space-y-5 pt-2 lg:pt-6">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Find trusted help in the Bhutanese community.
          </h1>
          <p className="text-base text-muted sm:text-lg">
            Food, rides, tutoring and more, from people your community already vouches for.
          </p>
        </div>
        <div className="max-w-2xl">
          <SearchBar />
        </div>
        <ChipRow label="Categories">
          {LISTING_CATEGORIES.map((name) => (
            <Chip key={name} href={`/search?category=${encodeURIComponent(name)}`} icon={categoryIcon(name)}>
              {name}
            </Chip>
          ))}
        </ChipRow>
      </section>

      <section aria-labelledby="latest-heading" className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 id="latest-heading" className="text-xl font-semibold tracking-tight">
            Just listed
          </h2>
          <Link href="/search" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-ink">
            View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {latest.isLoading ? (
          <ListingGridSkeleton />
        ) : latest.isError ? (
          <EmptyState
            icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
            title="Could not load listings"
            body="Check your connection and try again."
            action={<ButtonLink href="/search">Browse all</ButtonLink>}
          />
        ) : listings.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
            title="No listings yet"
            body="Be the first to list something for your community."
            action={<ButtonLink href="/post">Post a listing</ButtonLink>}
          />
        ) : (
          <ListingGrid>
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </ListingGrid>
        )}
      </section>

      <section aria-labelledby="browse-heading" className="space-y-4">
        <h2 id="browse-heading" className="text-xl font-semibold tracking-tight">
          Browse by category
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {LISTING_CATEGORIES.map((name) => {
            const meta = CATEGORY_META[name];
            return (
              <Link
                key={name}
                href={`/search?category=${encodeURIComponent(name)}`}
                className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-white p-4 transition-colors hover:border-line-strong"
              >
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-wash">
                  <meta.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{meta.description}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] bg-primary p-6 text-white sm:p-10">
        <h2 className="max-w-md text-2xl font-semibold tracking-tight sm:text-3xl">
          Offer something to your community. It is free.
        </h2>
        <p className="mt-2 max-w-md text-sm text-white/70">
          Post a listing in a few minutes and let people message you straight on WhatsApp.
        </p>
        <ButtonLink href="/post" variant="secondary" size="lg" className="mt-5 border-transparent">
          Post a listing
        </ButtonLink>
      </section>

      <footer className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm text-muted">
        <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-ink">
          Terms
        </Link>
        <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-ink">
          Privacy
        </Link>
        <span className="ml-auto">Bhutanese Marketplace</span>
      </footer>
    </div>
  );
}

function categoryIcon(name: (typeof LISTING_CATEGORIES)[number]) {
  const Icon = CATEGORY_META[name].icon;
  return <Icon className="h-4 w-4" aria-hidden="true" />;
}
