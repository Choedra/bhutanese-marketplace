"use client";

import { ArrowLeft, ImageOff, MapPin, Phone, Share2, Star } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { formatAvailabilityDays } from "@/src/features/listing/utils/availability";
import { useListing } from "@/src/features/listing/hooks/useListing";
import type { ListingDetails, ListingReview } from "@/src/features/listing/types/listing";
import { Avatar, Badge, Button, ButtonLink, Card, EmptyState, Skeleton, TrustBadge } from "@/src/ui";
import { useSession } from "@/src/session/useSession";
import { SaveButton } from "@/src/favourites/SaveButton";
import { assetUrl, formatLocation, formatPrice, whatsAppUrl } from "./format";

export function ListingScreen({ id }: { id: string }) {
  const { data: listing, isLoading, isError } = useListing(id);

  if (isLoading) return <ListingSkeleton />;

  if (isError || !listing) {
    return (
      <EmptyState
        icon={<ImageOff className="h-6 w-6" aria-hidden="true" />}
        title="Listing not found"
        body="It may have been removed or the link is wrong."
        action={<ButtonLink href="/search">Browse listings</ButtonLink>}
      />
    );
  }

  return <ListingView listing={listing} />;
}

function ListingView({ listing }: { listing: ListingDetails }) {
  const { lister } = listing;
  const { user } = useSession();
  const isOwner = Boolean(user && user.id === lister.userId);
  const days = formatAvailabilityDays(listing.availability);
  const reviews = listing.reviews ?? [];

  return (
    <div className="pb-24 lg:pb-0">
      <Link
        href="/search"
        className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to listings
      </Link>

      {isOwner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-wash px-4 py-3 text-sm">
          <span className="font-medium">This is your listing.</span>
          <ButtonLink href={`/me/listings/${listing.id}/edit`} variant="secondary" className="min-h-9 px-3 text-xs">
            Edit
          </ButtonLink>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="min-w-0 space-y-6">
          <Gallery images={listing.images} title={listing.listingTitle} />

          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{listing.listingCategory}</Badge>
              <Badge>{listing.serviceType}</Badge>
            </div>
            <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              {listing.listingTitle}
            </h1>
            <p className={`text-2xl font-semibold ${listing.pricingType === "FREE" ? "text-trust-ink" : ""}`}>
              {formatPrice(listing)}
            </p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {formatLocation(listing)}
                {listing.coverageSuburb ? `, covers ${listing.coverageSuburb}` : ""}
              </span>
              {listing.totalReviewer > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-ink text-ink" aria-hidden="true" />
                  <span className="font-medium text-ink">{listing.averageRating.toFixed(1)}</span>(
                  {listing.totalReviewer} reviews)
                </span>
              )}
            </p>
          </header>

          <Card className="flex items-center gap-3">
            <Avatar name={lister.name} src={assetUrl(lister.profileImageUrl)} className="h-12 w-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{lister.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <TrustBadge count={lister.activeVouches} />
                {lister.activeVouches === 0 && <span className="text-xs text-muted">No vouches yet</span>}
              </div>
            </div>
          </Card>

          {lister.vouches?.length > 0 && (
            <section aria-labelledby="vouched-by" className="space-y-3">
              <h2 id="vouched-by" className="text-lg font-semibold tracking-tight">
                Vouched for by
              </h2>
              <ul className="flex flex-wrap gap-2">
                {lister.vouches.slice(0, 12).map((vouch) => (
                  <li
                    key={vouch.vouchId}
                    className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-sm"
                  >
                    <Avatar name={vouch.voucherName} src={assetUrl(vouch.profileImageUrl)} className="h-7 w-7 text-xs" />
                    {vouch.voucherName}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="about" className="space-y-2">
            <h2 id="about" className="text-lg font-semibold tracking-tight">
              About this listing
            </h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-muted">{listing.description}</p>
          </section>

          <section aria-labelledby="details" className="space-y-3">
            <h2 id="details" className="text-lg font-semibold tracking-tight">
              Details
            </h2>
            <dl className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white text-sm">
              <Row label="Service type" value={listing.serviceType} />
              {days && <Row label="Available" value={days} />}
              {listing.dietaryOptions?.length > 0 && <Row label="Dietary" value={listing.dietaryOptions.join(", ")} />}
              <Row label="Views" value={String(listing.views)} />
            </dl>
          </section>

          <section aria-labelledby="reviews" className="space-y-3">
            <h2 id="reviews" className="text-lg font-semibold tracking-tight">
              Reviews
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted">No reviews yet.</p>
            ) : (
              <ul className="space-y-3">
                {reviews.map((review, index) => (
                  <ReviewItem key={review.reviewId ?? review.id ?? index} review={review} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="hidden lg:block">
          <Card className="sticky top-24 space-y-4">
            <div>
              <p className="text-2xl font-semibold">{formatPrice(listing)}</p>
              <p className="text-sm text-muted">{listing.listingTitle}</p>
            </div>
            <ContactActions listing={listing} stacked />
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <ContactActions listing={listing} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function ReviewItem({ review }: { review: ListingReview }) {
  const name = review.reviewerName ?? review.reviewer ?? "Community member";
  const when = review.submittedAt ?? review.createdAt;
  return (
    <li className="rounded-[var(--radius-card)] border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <Avatar name={name} src={assetUrl(review.profileImageUrl)} className="h-9 w-9 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          {when && (
            <p className="text-xs text-faint">{new Date(when).toLocaleDateString("en-AU", { dateStyle: "medium" })}</p>
          )}
        </div>
        {typeof review.rating === "number" && (
          <span className="inline-flex items-center gap-1 text-sm font-medium">
            <Star className="h-4 w-4 fill-ink text-ink" aria-hidden="true" />
            {review.rating}
          </span>
        )}
      </div>
      {review.comment && <p className="mt-2 text-sm text-muted">{review.comment}</p>}
    </li>
  );
}

/** Swipeable photos on phones (scroll-snap), with a counter. */
function Gallery({ images, title }: { images: ListingDetails["images"]; title: string }) {
  const sorted = [...(images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const scroller = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);

  if (sorted.length === 0) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-[var(--radius-card)] bg-wash text-faint sm:aspect-[16/9]">
        <ImageOff className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="relative -mx-4 sm:mx-0">
      <ul
        ref={scroller}
        onScroll={(event) => {
          const el = event.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:rounded-[var(--radius-card)]"
        aria-label={`Photos of ${title}`}
      >
        {sorted.map((image, i) => (
          <li key={image.imageId} className="aspect-[4/3] w-full shrink-0 snap-center bg-wash sm:aspect-[16/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(image.imageUrl)}
              alt={i === 0 ? title : `${title}, photo ${i + 1}`}
              className="h-full w-full object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </li>
        ))}
      </ul>
      {sorted.length > 1 && (
        <span className="absolute bottom-3 right-3 rounded-md bg-ink/75 px-2 py-1 text-xs font-medium text-white">
          {index + 1} / {sorted.length}
        </span>
      )}
    </div>
  );
}

/** WhatsApp, call and share. WhatsApp is the main way people contact each other. */
function ContactActions({ listing, stacked }: { listing: ListingDetails; stacked?: boolean }) {
  // Empty on the server, the real origin in the browser, without an effect.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState(false);

  const whatsapp = origin ? whatsAppUrl(listing, origin) : null;
  const phone = listing.lister.phoneNumber;

  async function share() {
    const url = `${window.location.origin}/listing/${listing.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.listingTitle, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sharing was cancelled; nothing to do.
    }
  }

  const noContact = !whatsapp && !phone;

  return (
    <div className={stacked ? "flex flex-col gap-2" : "mx-auto flex max-w-3xl gap-2"}>
      {whatsapp && (
        <ButtonLink href={whatsapp} variant="whatsapp" size="lg" block={stacked} className={stacked ? "" : "flex-1"} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </ButtonLink>
      )}
      {phone && (
        <ButtonLink href={`tel:${phone}`} variant={whatsapp ? "secondary" : "primary"} size="lg" block={stacked} className={stacked ? "" : whatsapp ? "" : "flex-1"}>
          <Phone className="h-4 w-4" aria-hidden="true" />
          {stacked || !whatsapp ? "Call" : <span className="sr-only">Call</span>}
        </ButtonLink>
      )}
      {noContact && (
        <p className="flex-1 self-center text-sm text-muted">This seller has not shared contact details.</p>
      )}
      <SaveButton listingId={listing.id} listingTitle={listing.listingTitle} look="button" label={stacked} block={stacked} />
      <Button variant="secondary" size="lg" block={stacked} onClick={share} aria-label="Share listing">
        <Share2 className="h-4 w-4" aria-hidden="true" />
        {stacked ? (copied ? "Link copied" : "Share") : copied ? "Copied" : <span className="sr-only">Share</span>}
      </Button>
    </div>
  );
}

function ListingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="aspect-[4/3] w-full sm:aspect-[16/9]" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-6 w-1/4" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}
