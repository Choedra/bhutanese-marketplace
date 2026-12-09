"use client";

import { Eye, ImageOff, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useDeleteListing } from "@/src/features/listing/hooks/useDeleteListing";
import { useMyListings } from "@/src/features/listing/hooks/useMyListings";
import type { Listing } from "@/src/features/listing/types/listing";
import { formatLocation, formatPrice } from "@/src/market/format";
import { ListingPhoto } from "@/src/ui/ListingPhoto";
import { RequireAuth } from "@/src/session/RequireAuth";
import { Alert, Badge, Button, ButtonLink, EmptyState, Sheet, Skeleton, toast } from "@/src/ui";

export function MyListingsScreen() {
  return (
    <RequireAuth>
      <MyListings />
    </RequireAuth>
  );
}

function MyListings() {
  const listings = useMyListings();
  const remove = useDeleteListing();
  const [toDelete, setToDelete] = useState<Listing | null>(null);

  const items = listings.data?.listings ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">My listings</h1>
        <ButtonLink href="/post">
          <Plus className="h-4 w-4" aria-hidden="true" /> New listing
        </ButtonLink>
      </div>

      {listings.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : listings.isError ? (
        <Alert tone="error">{listings.error.message}</Alert>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Plus className="h-6 w-6" aria-hidden="true" />}
          title="You have no listings yet"
          body="Post your first listing and people in the community can message you on WhatsApp."
          action={<ButtonLink href="/post">Post a listing</ButtonLink>}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((listing) => (
            <li key={listing.id}>
              <ListingRow listing={listing} onDelete={() => setToDelete(listing)} />
            </li>
          ))}
        </ul>
      )}

      <Sheet open={Boolean(toDelete)} onClose={() => !remove.isPending && setToDelete(null)} title="Delete this listing?">
        <div className="space-y-4">
          <p className="text-sm text-muted">
            <span className="font-medium text-ink">{toDelete?.listingTitle}</span> will be removed for everyone. This
            cannot be undone.
          </p>
          {remove.isError && <Alert tone="error">{remove.error.message}</Alert>}
          <div className="flex gap-2">
            <Button variant="secondary" block onClick={() => setToDelete(null)} disabled={remove.isPending}>
              Keep it
            </Button>
            <Button
              variant="danger"
              block
              disabled={remove.isPending}
              onClick={() => {
                if (!toDelete) return;
                remove.mutate(toDelete.id, {
                  onSuccess: () => {
                    setToDelete(null);
                    toast("Listing deleted.");
                  },
                });
              }}
            >
              {remove.isPending ? "Deleting" : "Delete"}
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function ListingRow({ listing, onDelete }: { listing: Listing; onDelete: () => void }) {
  const image = [...(listing.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  const status = listing.status ? listing.status.charAt(0) + listing.status.slice(1).toLowerCase() : "";

  return (
    <div className="flex gap-3 rounded-[var(--radius-card)] border border-line bg-white p-3">
      <Link href={`/listing/${listing.id}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-wash">
        {image ? (
          <ListingPhoto src={image.imageUrl} sizes="96px" />
        ) : (
          <span className="grid h-full w-full place-items-center text-faint">
            <ImageOff className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/listing/${listing.id}`} className="line-clamp-1 font-semibold hover:underline">
            {listing.listingTitle}
          </Link>
          {status && <Badge tone={listing.status === "ACTIVE" ? "accent" : "neutral"}>{status}</Badge>}
        </div>
        <p className="text-sm font-medium">{formatPrice(listing)}</p>
        <p className="line-clamp-1 text-xs text-muted">{formatLocation(listing)}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1 text-xs text-faint">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" /> {listing.views}
          </span>
          <div className="flex gap-1">
            <ButtonLink href={`/me/listings/${listing.id}/edit`} variant="secondary" className="min-h-9 px-3 text-xs">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
            </ButtonLink>
            <Button variant="ghost" onClick={onDelete} aria-label={`Delete ${listing.listingTitle}`} className="min-h-9 px-3">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
