"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Eye,
  Flag,
  ImageOff,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Pencil,
  Share2,
  ShieldCheck,
  Star,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { formatAvailabilityDays } from "@/src/features/listing/utils/availability";
import { useListing } from "@/src/features/listing/hooks/useListing";
import type { ListingDetails, ListingReview } from "@/src/features/listing/types/listing";
import { Alert, Avatar, Badge, Button, ButtonLink, Card, EmptyState, Skeleton } from "@/src/ui";
import { getReviewEligibility, recordWhatsAppContact } from "@/src/history/api";
import { MarkDoneSheet } from "@/src/history/MarkDoneSheet";
import { ReviewSheet } from "@/src/history/ReviewSheet";
import { useSession } from "@/src/session/useSession";
import { SaveButton } from "@/src/favourites/SaveButton";
import { ListingPhoto } from "@/src/ui/ListingPhoto";
import { MEMBERS_ONLY_WHATSAPP, assetUrl, formatLocation, formatPrice, whatsAppUrl } from "./format";
import { ReportSheet } from "./ReportSheet";

/**
 * `initial` is the listing as the server loaded it, so search engines and slow phones get the full
 * page at once. It has no contact details, so signed-in members fetch the full listing.
 */
export function ListingScreen({ id, initial }: { id: string; initial?: ListingDetails }) {
  const { data: listing, isLoading, isError, refetch } = useListing(id, initial);
  const { signedIn } = useSession();

  useEffect(() => {
    if (initial && signedIn) void refetch();
  }, [initial, signedIn, refetch]);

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
  const isBuyer = user?.accessType === "BUYER" && !isOwner;
  const days = formatAvailabilityDays(listing.availability);
  const reviews = listing.reviews ?? [];
  const listed = listing.createdAt ? new Date(listing.createdAt) : null;

  // On phones these follow the listing text; from `lg` up they sit in the right-hand column.
  const panels = (
    <>
      {isOwner && <RequestReviewCard listing={listing} />}
      {isBuyer && <ReviewCard listing={listing} />}
      <SafetyNote />
    </>
  );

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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="min-w-0 space-y-6">
          <Gallery images={listing.images} title={listing.listingTitle} />

          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{listing.listingCategory}</Badge>
              <Badge>{listing.serviceType}</Badge>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                {listing.listingTitle}
              </h1>
              <p className={`text-2xl font-semibold ${listing.pricingType === "FREE" ? "text-trust-ink" : ""}`}>
                {formatPrice(listing)}
              </p>
            </div>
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
                  {listing.totalReviewer} {listing.totalReviewer === 1 ? "review" : "reviews"})
                </span>
              )}
              {listed && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Listed {listed.toLocaleDateString("en-AU", { dateStyle: "medium" })}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4" aria-hidden="true" />
                {listing.views} {listing.views === 1 ? "view" : "views"}
              </span>
            </p>
          </header>

          <div className="lg:hidden">
            <ListerCard listing={listing} footer={<ReportLink listing={listing} isOwner={isOwner} />} />
          </div>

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

          <div className="space-y-4 lg:hidden">{panels}</div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <ListerCard
              listing={listing}
              actions={<ContactActions listing={listing} stacked />}
              footer={<ReportLink listing={listing} isOwner={isOwner} />}
            />
            {panels}
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <ContactActions listing={listing} />
      </div>
    </div>
  );
}

/** The lister: who they are, who vouches for them, how they are rated, and how to reach them. */
function ListerCard({ listing, actions, footer }: { listing: ListingDetails; actions?: ReactNode; footer?: ReactNode }) {
  const { lister } = listing;
  const vouches = lister.vouches ?? [];
  const listed = listing.createdAt
    ? new Date(listing.createdAt).toLocaleDateString("en-AU", { month: "short", year: "numeric" })
    : "";
  const stats = [
    { label: "Rating", value: listing.totalReviewer > 0 ? listing.averageRating.toFixed(1) : "New" },
    { label: listing.totalReviewer === 1 ? "Review" : "Reviews", value: String(listing.totalReviewer) },
    ...(listed ? [{ label: "Listed", value: listed }] : []),
  ];

  return (
    <Card className="space-y-4">
      {/* The whole row opens the lister's profile, and looks like it does. */}
      <Link
        href={`/listers/${lister.userId}`}
        aria-label={`View ${lister.name}'s profile`}
        className="group/lister -mx-2 -mt-2 flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-wash active:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Avatar name={lister.name} src={assetUrl(lister.profileImageUrl)} className="h-14 w-14 text-base" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-faint">Listed by</p>
          <p className="truncate text-lg font-semibold tracking-tight">{lister.name}</p>
          <p className="text-sm font-medium text-trust-ink group-hover/lister:underline group-hover/lister:underline-offset-4">
            View profile
          </p>
        </div>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-faint transition-transform group-hover/lister:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>

      {vouches.length > 0 ? (
        <details className="group rounded-xl bg-trust-tint">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-trust-ink [&::-webkit-details-marker]:hidden">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">
              Vouched by {lister.activeVouches} {lister.activeVouches === 1 ? "member" : "members"}
            </span>
            <span className="flex -space-x-2" aria-hidden="true">
              {vouches.slice(0, 3).map((vouch) => (
                <Avatar
                  key={vouch.vouchId}
                  name={vouch.voucherName}
                  src={assetUrl(vouch.profileImageUrl)}
                  className="h-7 w-7 text-[10px] ring-2 ring-trust-tint"
                />
              ))}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="space-y-1 px-3 pb-3">
            {vouches.map((vouch) => (
              <li key={vouch.vouchId} className="flex items-center gap-2 text-sm text-ink">
                <Avatar name={vouch.voucherName} src={assetUrl(vouch.profileImageUrl)} className="h-7 w-7 text-[10px]" />
                {vouch.voucherName}
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="rounded-xl bg-wash px-3 py-3 text-sm text-muted">No one has vouched for this lister yet.</p>
      )}

      <dl className={`grid divide-x divide-line rounded-xl border border-line ${stats.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {stats.map((stat) => (
          <div key={stat.label} className="px-2 py-3 text-center">
            <dd className="text-base font-semibold tabular-nums">{stat.value}</dd>
            <dt className="text-xs text-muted">{stat.label}</dt>
          </div>
        ))}
      </dl>

      {actions}
      {footer}
    </Card>
  );
}

/** Report the lister. Signed-out visitors sign in first; listers can't report their own listing. */
function ReportLink({ listing, isOwner }: { listing: ListingDetails; isOwner: boolean }) {
  const { signedIn } = useSession();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  if (isOwner) return null;

  const className =
    "flex min-h-10 w-full items-center justify-center gap-1.5 text-sm font-medium text-danger hover:underline underline-offset-4";
  if (sent) {
    return (
      <p role="status" className="rounded-xl bg-wash px-3 py-2.5 text-center text-sm text-muted">
        Thanks for your report. An admin will look into it.
      </p>
    );
  }
  if (!signedIn) {
    return (
      <Link href={`/sign-in?next=${encodeURIComponent(`/listing/${listing.id}`)}`} className={className}>
        <Flag className="h-4 w-4" aria-hidden="true" /> Report scam or suspicious activity
      </Link>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Flag className="h-4 w-4" aria-hidden="true" /> Report scam or suspicious activity
      </button>
      <ReportSheet
        listingId={listing.id}
        listerName={listing.lister.name}
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => {
          setOpen(false);
          setSent(true);
        }}
      />
    </>
  );
}

/** For the lister: mark the service done for a buyer, which emails them an invitation to review. */
function RequestReviewCard({ listing }: { listing: ListingDetails }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-wash">
          <MessageSquareText className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="font-semibold">Ask for a review</h2>
          <p className="text-sm leading-6 text-muted">
            Did someone use this service? Mark it as done and we&apos;ll email them an invitation to review it.
          </p>
        </div>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      <Button block onClick={() => setOpen(true)}>
        Mark as done for a buyer
      </Button>
      <Link href="/me/history" className="block text-center text-sm font-medium text-muted hover:text-ink">
        Service history
      </Link>
      <MarkDoneSheet
        listingId={listing.id}
        open={open}
        onClose={() => setOpen(false)}
        onDone={(message) => {
          setOpen(false);
          setNotice(message);
        }}
      />
    </Card>
  );
}

/**
 * For buyers: once they have contacted the lister on WhatsApp, been invited, or had the service
 * marked done, they can review it here.
 */
function ReviewCard({ listing }: { listing: ListingDetails }) {
  const client = useQueryClient();
  const eligibility = useQuery({
    queryKey: ["review-eligibility", listing.id],
    queryFn: () => getReviewEligibility(listing.id),
    retry: false,
  });
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const data = eligibility.data;
  if (!data) return null;

  let body: ReactNode;
  if (sent) {
    body = <Alert tone="success">Thanks! Your review was sent for approval.</Alert>;
  } else if (data.reviewAlreadyExists) {
    body = <p className="text-sm leading-6 text-muted">You have reviewed this listing. Thank you.</p>;
  } else if (data.canReview) {
    body = (
      <>
        <p className="text-sm leading-6 text-muted">
          Used this service? Your review helps others in the community choose with confidence.
        </p>
        <Button block onClick={() => setOpen(true)}>
          <Star className="h-4 w-4" aria-hidden="true" /> Write a review
        </Button>
      </>
    );
  } else {
    body = (
      <p className="text-sm leading-6 text-muted">
        Once you&apos;ve contacted {listing.lister.name} on WhatsApp, you can come back here to review the service.
      </p>
    );
  }

  return (
    <Card className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <Star className="h-4 w-4" aria-hidden="true" /> Your review
      </h2>
      {body}
      <ReviewSheet
        listingId={listing.id}
        listingTitle={listing.listingTitle}
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => {
          setOpen(false);
          setSent(true);
          void client.invalidateQueries({ queryKey: ["review-eligibility", listing.id] });
        }}
      />
    </Card>
  );
}

function SafetyNote() {
  return (
    <div className="flex gap-3 rounded-[var(--radius-card)] bg-wash p-4">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-trust-ink" aria-hidden="true" />
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">Before you book</h2>
        <p className="text-sm leading-6 text-muted">
          Confirm the details, price and availability directly with the lister. Never pay before you have met or are
          sure the service is real.
        </p>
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
          <li key={image.imageId} className="relative aspect-[4/3] w-full shrink-0 snap-center bg-wash sm:aspect-[16/9]">
            <ListingPhoto
              src={image.imageUrl}
              alt={i === 0 ? title : `${title}, photo ${i + 1}`}
              sizes="(min-width: 1024px) 720px, 100vw"
              eager={i === 0}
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

/** WhatsApp, save and share. WhatsApp is the main way people contact each other. */
function ContactActions({ listing, stacked }: { listing: ListingDetails; stacked?: boolean }) {
  // Empty on the server, the real origin in the browser, without an effect.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState(false);
  const client = useQueryClient();

  const { signedIn, user } = useSession();
  // Buyers who message a lister can review them later. Listers and admins are not recorded.
  const recordsContact = user?.accessType === "BUYER" && user.id !== listing.lister.userId;
  // A signed-in member waits for the real link: the server's copy only has a placeholder.
  const waiting = signedIn && listing.lister.whatsappLink === MEMBERS_ONLY_WHATSAPP;
  const whatsapp = origin && !waiting ? whatsAppUrl(listing, origin) : null;
  // Contact details are for members: signed-out visitors go to sign in, then come back here.
  const signIn = `/sign-in?next=${encodeURIComponent(`/listing/${listing.id}`)}`;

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

  // Checked on the link itself: `whatsapp` is still null on the server, before the origin is known.
  const noContact = !listing.lister.whatsappLink;
  // Square icon buttons in the phone bar, so WhatsApp gets the rest of the width.
  const iconOnly = "w-12 shrink-0 px-0!";
  const shareButton = (
    <Button
      variant="secondary"
      size="lg"
      block={stacked}
      className={stacked ? "" : iconOnly}
      onClick={share}
      aria-label={stacked ? undefined : "Share listing"}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      {copied ? "Copied" : stacked ? "Share" : <span className="sr-only">Share</span>}
    </Button>
  );

  // The lister's own listing: no point messaging or saving yourself.
  if (user && user.id === listing.lister.userId) {
    return (
      <div className={stacked ? "grid grid-cols-2 gap-2" : "mx-auto flex max-w-3xl gap-2"}>
        <ButtonLink href={`/me/listings/${listing.id}/edit`} size="lg" block={stacked} className={stacked ? "" : "flex-1"}>
          <Pencil className="h-4 w-4" aria-hidden="true" /> Edit listing
        </ButtonLink>
        {shareButton}
      </div>
    );
  }

  return (
    <div className={stacked ? "flex flex-col gap-2" : "mx-auto flex max-w-3xl gap-2"}>
      {whatsapp && (
        <ButtonLink
          href={signedIn ? whatsapp : signIn}
          variant="whatsapp"
          size="lg"
          block={stacked}
          className={stacked ? "" : "flex-1"}
          {...(signedIn ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          onClick={() => {
            // WhatsApp opens in a new tab, so this page stays and the request finishes. The buyer can then review.
            if (signedIn && recordsContact) {
              recordWhatsAppContact(listing.id)
                .then(() => client.invalidateQueries({ queryKey: ["review-eligibility", listing.id] }))
                .catch(() => {});
            }
          }}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {stacked ? "Message on WhatsApp" : "WhatsApp"}
        </ButtonLink>
      )}
      {noContact && (
        <p className="flex-1 self-center text-sm text-muted">This lister has not shared contact details.</p>
      )}
      {stacked && !signedIn && !noContact && (
        <p className="text-center text-xs text-muted">You&apos;ll be asked to sign in first.</p>
      )}
      {stacked ? (
        <div className="grid grid-cols-2 gap-2">
          <SaveButton listingId={listing.id} listingTitle={listing.listingTitle} look="button" label block />
          {shareButton}
        </div>
      ) : (
        <>
          <SaveButton listingId={listing.id} listingTitle={listing.listingTitle} look="button" className={iconOnly} />
          {shareButton}
        </>
      )}
    </div>
  );
}

export function ListingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="aspect-[4/3] w-full sm:aspect-[16/9]" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-6 w-1/4" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}
