"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useListing } from "@/src/features/listing/hooks/useListing";
import { useUpdateListing } from "@/src/features/listing/hooks/useUpdateListing";
import type { ListingDetails } from "@/src/features/listing/types/listing";
import { AVAILABILITY_DAYS, availabilityDays, type AvailabilityDay } from "@/src/features/listing/utils/availability";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Button, ButtonLink, EmptyState, Field, Skeleton, toast } from "@/src/ui";
import { AvailabilityPicker } from "./AvailabilityPicker";
import { PhotoPicker } from "./PhotoPicker";
import { PricingFields, type PricingType } from "./PricingFields";
import { MAX_PHOTOS } from "./imageUtils";

export function EditListingScreen({ id }: { id: string }) {
  return (
    <RequireAuth>
      <EditLoader id={id} />
    </RequireAuth>
  );
}

function EditLoader({ id }: { id: string }) {
  const { user } = useSession();
  const listing = useListing(id);

  if (listing.isLoading) return <Skeleton className="mx-auto h-80 max-w-xl" />;

  // The backend enforces ownership; this just avoids showing a form that will fail.
  if (listing.isError || !listing.data || listing.data.lister.userId !== user?.id) {
    return (
      <EmptyState
        title="Listing not found"
        body="It may have been removed, or it belongs to someone else."
        action={<ButtonLink href="/me/listings">My listings</ButtonLink>}
      />
    );
  }

  return <EditForm listing={listing.data} />;
}

function EditForm({ listing }: { listing: ListingDetails }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const update = useUpdateListing();

  const [pricingType, setPricingType] = useState<PricingType>(listing.pricingType);
  const [rate, setRate] = useState(listing.rateAmount != null ? String(listing.rateAmount) : "");
  const [days, setDays] = useState<AvailabilityDay[]>(() => availabilityDays(listing.availability));
  const [coverage, setCoverage] = useState(listing.coverageSuburb ?? "");
  const [keptIds, setKeptIds] = useState(() => listing.images.map((image) => image.imageId));
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (days.length === 0) found.days = "Pick at least one day.";
    if (pricingType === "PAID" && !(Number(rate) >= 0.01)) found.rate = "Enter a price of at least $0.01.";
    const photoCount = keptIds.length + files.length;
    if (photoCount < 1 || photoCount > MAX_PHOTOS) found.photos = `Keep between 1 and ${MAX_PHOTOS} photos.`;
    setErrors(found);
    setServerError("");
    if (Object.keys(found).length) return;

    update.mutate(
      {
        listingId: listing.id,
        data: {
          coverageSuburb: coverage.trim(),
          pricingType,
          rateAmount: pricingType === "FREE" ? null : Number(rate),
          availability: AVAILABILITY_DAYS.filter((d) => days.includes(d)).join(","),
          retainedImageIds: keptIds,
          images: files,
        },
      },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["market"] });
          void queryClient.invalidateQueries({ queryKey: ["listings"] });
          toast("Changes saved.");
          router.replace(`/listing/${listing.id}`);
        },
        onError: (error) => setServerError(error.message || "Could not save your changes."),
      },
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href="/me/listings" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My listings
      </Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Edit listing</h1>
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">{listing.listingTitle}</span>. The title, category and description
          cannot be changed after publishing.
        </p>
      </div>

      <form onSubmit={submit} noValidate className="space-y-7">
        <PhotoPicker
          existing={listing.images}
          keptIds={keptIds}
          onKeptChange={(ids) => {
            setKeptIds(ids);
            setErrors((c) => ({ ...c, photos: "" }));
          }}
          files={files}
          onFilesChange={(f) => {
            setFiles(f);
            setErrors((c) => ({ ...c, photos: "" }));
          }}
          error={errors.photos}
        />
        <PricingFields pricingType={pricingType} onPricingType={setPricingType} rate={rate} onRate={setRate} error={errors.rate} />
        <AvailabilityPicker value={days} onChange={setDays} error={errors.days} />
        <Field
          label="Areas you cover (optional)"
          value={coverage}
          onChange={(e) => setCoverage(e.target.value)}
          maxLength={500}
          placeholder="e.g. Sydney, Parramatta, Blacktown"
        />
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <div className="flex gap-2">
          <ButtonLink href="/me/listings" variant="secondary" size="lg">
            Cancel
          </ButtonLink>
          <Button type="submit" size="lg" className="flex-1" disabled={update.isPending}>
            {update.isPending ? "Saving" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
