import { Eye, ImageOff, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ListingSearchResult } from "@/src/features/listing/types/listing";
import { SaveButton } from "@/src/favourites/SaveButton";
import { Badge } from "@/src/ui";
import { assetUrl, formatLocation, formatPrice } from "./format";

/** One listing in a grid: photo first, then price, title, place and rating. */
export function ListingCard({ listing }: { listing: ListingSearchResult }) {
  const image = [...(listing.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  const free = listing.pricingType === "FREE";

  return (
    // The heart sits beside the link, not inside it: a button inside a link is invalid and confuses screen readers.
    <div className="relative">
      <Link
        href={`/listing/${listing.id}`}
        className="group block overflow-hidden rounded-[var(--radius-card)] border border-line bg-white transition-colors hover:border-line-strong"
      >
        <div className="relative aspect-[4/3] bg-wash">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={assetUrl(image.imageUrl)}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-faint">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <span className="absolute left-2 top-2">
            <Badge>{listing.listingCategory}</Badge>
          </span>
        </div>
        <div className="space-y-1 p-3">
          <p className={free ? "text-base font-semibold text-trust-ink" : "text-base font-semibold"}>
            {formatPrice(listing)}
          </p>
          <h3 className="line-clamp-1 text-sm font-medium">{listing.listingTitle}</h3>
          <p className="line-clamp-1 text-xs text-muted">{formatLocation(listing)}</p>
          <div className="flex items-center gap-3 pt-1 text-xs text-faint">
            {listing.totalReviewer > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-ink text-ink" aria-hidden="true" />
                <span className="font-medium text-ink">{listing.averageRating.toFixed(1)}</span>({listing.totalReviewer}
                )
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {listing.views}
            </span>
            <span className="line-clamp-1 min-w-0">{listing.listerName}</span>
          </div>
        </div>
      </Link>
      <SaveButton listingId={listing.id} listingTitle={listing.listingTitle} className="absolute right-0.5 top-0.5" />
    </div>
  );
}

export function ListingGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}

export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ListingGrid>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          <div className="aspect-[4/3] animate-pulse bg-wash" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-1/3 animate-pulse rounded bg-wash" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-wash" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-wash" />
          </div>
        </div>
      ))}
    </ListingGrid>
  );
}
