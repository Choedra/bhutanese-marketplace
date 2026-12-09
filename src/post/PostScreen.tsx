"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LISTING_CATEGORIES, LISTING_STATES, stateName } from "@/src/features/listing/constants/categories";
import { useCreateListing } from "@/src/features/listing/hooks/useCreateListing";
import { useMyRestrictions } from "@/src/features/lister-restrictions/hooks/useMyRestrictions";
import { AVAILABILITY_DAYS, formatAvailabilityDays, type AvailabilityDay } from "@/src/features/listing/utils/availability";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Button, ButtonLink, Chip, Field, Skeleton, Stepper, toast, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/ui";
import { AvailabilityPicker } from "./AvailabilityPicker";
import { PhotoPicker } from "./PhotoPicker";
import { PricingFields, type PricingType } from "./PricingFields";
import { MAX_PHOTOS } from "./imageUtils";

const STEPS = ["Basics", "Photos", "Details", "Price and area", "Review"];
const DRAFT_KEY = "bhutanese-marketplace-post-draft-v1";

const SERVICE_SUGGESTIONS: Record<string, string[]> = {
  "Food & Catering": ["Home Catering", "Community Meal", "Restaurant", "Meal Preparation", "Food Delivery"],
  Education: ["Tutoring", "Language Lessons", "Study Help", "Workshop"],
  Transport: ["Airport Pickup", "Car Rental", "Moving Help", "Ride Share"],
  "Home Services": ["Cleaning", "Repairs", "Childcare", "Tailoring"],
  "Beauty & Wellness": ["Hair", "Beauty", "Massage", "Wellbeing"],
  "Professional Services": ["Tax Return", "Resume Help", "Career Advice", "Translation"],
  Clothing: ["Traditional Clothing", "Tailoring", "Second-hand"],
  Other: ["Other"],
};

type Draft = {
  title: string;
  category: string;
  serviceType: string;
  description: string;
  suburb: string;
  state: string;
  postcode: string;
  coverage: string;
  pricingType: PricingType;
  rate: string;
  days: AvailabilityDay[];
};

const EMPTY: Draft = {
  title: "",
  category: "",
  serviceType: "",
  description: "",
  suburb: "",
  state: "",
  postcode: "",
  coverage: "",
  pricingType: "PAID",
  rate: "",
  days: [],
};

function loadDraft(): Draft {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function PostScreen() {
  return (
    <RequireAuth>
      <PostGate />
    </RequireAuth>
  );
}

/** Only listers who are not restricted can post. */
function PostGate() {
  const { user } = useSession();
  const restrictions = useMyRestrictions();

  if (user?.accessType !== "LISTER") {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Post a listing</h1>
        <Alert>Only lister accounts can post listings. Create a lister account to offer a service.</Alert>
        <ButtonLink href="/" variant="secondary">
          Back to browsing
        </ButtonLink>
      </div>
    );
  }

  if (restrictions.isPending) return <Skeleton className="mx-auto h-64 max-w-xl" />;

  if (restrictions.isError) {
    return (
      <div className="mx-auto max-w-xl">
        <Alert tone="error">{restrictions.error.message || "Could not check your account. Please try again."}</Alert>
      </div>
    );
  }

  if (!restrictions.data.canCreateListings) {
    const r = restrictions.data;
    return (
      <div className="mx-auto flex max-w-xl gap-3 rounded-[var(--radius-card)] border border-line bg-white p-5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-2 text-sm">
          <h1 className="text-lg font-semibold">Posting is restricted</h1>
          <p className="text-muted">{r.message ?? "Your account cannot create new listings right now."}</p>
          {r.reference && <p className="text-muted">Reference: {r.reference}</p>}
          {r.sourceListingTitle && <p className="text-muted">Reported listing: {r.sourceListingTitle}</p>}
          {r.appealAllowed && <p className="font-medium">You can appeal this restriction.</p>}
          <ButtonLink href="/me/account" variant="secondary" className="mt-1">
            View account status
          </ButtonLink>
        </div>
      </div>
    );
  }

  return <PostForm />;
}

function PostForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const create = useCreateListing();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        // Private mode or full storage: the draft just will not be saved.
      }
      return next;
    });
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function check(forStep: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (forStep === 0) {
      if (!draft.title.trim()) e.title = "Give your listing a title.";
      else if (draft.title.trim().length > 180) e.title = "Keep the title under 180 characters.";
      if (!draft.category) e.category = "Choose a category.";
      if (!draft.serviceType.trim()) e.serviceType = "Say what kind of service this is.";
      else if (draft.serviceType.trim().length > 120) e.serviceType = "Keep this under 120 characters.";
    }
    if (forStep === 1) {
      if (photos.length < 1) e.photos = "Add at least one photo.";
      else if (photos.length > MAX_PHOTOS) e.photos = `Use at most ${MAX_PHOTOS} photos.`;
    }
    if (forStep === 2) {
      if (draft.description.trim().length < 10) e.description = "Write a few sentences about your service.";
    }
    if (forStep === 3) {
      if (draft.days.length === 0) e.days = "Pick at least one day.";
      if (draft.pricingType === "PAID" && !(Number(draft.rate) >= 0.01)) e.rate = "Enter a price of at least $0.01.";
      if (!draft.suburb.trim()) e.suburb = "Enter your suburb.";
      if (!draft.state) e.state = "Choose a state.";
      if (!/^\d{4}$/.test(draft.postcode.trim())) e.postcode = "Enter a 4-digit postcode.";
      if (draft.coverage.length > 500) e.coverage = "Keep this under 500 characters.";
    }
    return e;
  }

  function next() {
    const found = check(step);
    setErrors(found);
    if (Object.keys(found).length) return;
    setServerError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setServerError("");
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function publish() {
    // Re-check everything: someone may have jumped back and edited a step.
    for (let s = 0; s < STEPS.length - 1; s++) {
      const found = check(s);
      if (Object.keys(found).length) {
        setErrors(found);
        setStep(s);
        return;
      }
    }
    setServerError("");
    create.mutate(
      {
        data: {
          listingTitle: draft.title.trim(),
          listingCategory: draft.category,
          suburb: draft.suburb.trim(),
          state: draft.state,
          postcode: draft.postcode.trim(),
          coverageSuburb: draft.coverage.trim(),
          description: draft.description.trim(),
          serviceType: draft.serviceType.trim(),
          dietaryOptions: [],
          availability: AVAILABILITY_DAYS.filter((d) => draft.days.includes(d)).join(","),
          pricingType: draft.pricingType,
          rateAmount: draft.pricingType === "PAID" ? Number(draft.rate) : null,
        },
        images: photos,
      },
      {
        onSuccess: (created) => {
          try {
            localStorage.removeItem(DRAFT_KEY);
          } catch {
            // Nothing to clear.
          }
          void queryClient.invalidateQueries({ queryKey: ["market"] });
          void queryClient.invalidateQueries({ queryKey: ["listings"] });
          void queryClient.invalidateQueries({ queryKey: ["my-listings"] });
          toast("Your listing is live.");
          router.replace(`/listing/${created.id}`);
        },
        onError: (error) => setServerError(error.message || "Could not publish your listing. Please try again."),
      },
    );
  }

  const suggestions = SERVICE_SUGGESTIONS[draft.category] ?? [];
  const listId = "service-type-suggestions";

  return (
    <div className="mx-auto max-w-xl space-y-6 pb-4">
      <Stepper steps={STEPS} current={step} />

      {step === 0 && (
        <section className="space-y-5">
          <Field
            label="Title"
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Authentic Bhutanese home cooking"
            maxLength={180}
            error={errors.title}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium">Category</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
              {LISTING_CATEGORIES.map((name) => (
                <Chip key={name} selected={draft.category === name} onClick={() => set("category", name)}>
                  {name}
                </Chip>
              ))}
            </div>
            {errors.category && (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.category}
              </p>
            )}
          </div>
          <Field
            label="What kind of service?"
            value={draft.serviceType}
            onChange={(e) => set("serviceType", e.target.value)}
            list={listId}
            placeholder={suggestions[0] ?? "e.g. Tutoring"}
            maxLength={120}
            error={errors.serviceType}
          />
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-3">
          <p className="text-muted">Clear photos get more messages. Take them in good light.</p>
          <PhotoPicker files={photos} onFilesChange={(f) => { setPhotos(f); setErrors((c) => ({ ...c, photos: "" })); }} error={errors.photos} />
        </section>
      )}

      {step === 2 && (
        <section className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Describe your service
          </label>
          <textarea
            id="description"
            value={draft.description}
            onChange={(e) => set("description", e.target.value)}
            rows={8}
            placeholder="What you offer, what is included, how people can book you, and anything they should know."
            aria-invalid={errors.description ? true : undefined}
            className="w-full rounded-xl border border-line-strong bg-white p-3.5 text-base outline-none focus:border-ink sm:text-sm"
          />
          {errors.description && (
            <p role="alert" className="text-xs font-medium text-danger">
              {errors.description}
            </p>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-6">
          <PricingFields
            pricingType={draft.pricingType}
            onPricingType={(v) => set("pricingType", v)}
            rate={draft.rate}
            onRate={(v) => set("rate", v)}
            error={errors.rate}
          />
          <AvailabilityPicker value={draft.days} onChange={(d) => set("days", d)} error={errors.days} />
          <div className="space-y-4">
            <Field label="Suburb" value={draft.suburb} onChange={(e) => set("suburb", e.target.value)} autoComplete="address-level2" placeholder="e.g. Parramatta" error={errors.suburb} />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="state" className="text-sm font-medium">
                  State
                </label>
                <Select value={draft.state || undefined} onValueChange={(value) => set("state", value)}>
                  <SelectTrigger id="state" aria-invalid={errors.state ? true : undefined}>
                    <SelectValue placeholder="Choose" />
                  </SelectTrigger>
                  <SelectContent>
                    {LISTING_STATES.map((s) => (
                      <SelectItem key={s.code} value={s.code}>
                        {s.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {errors.state}
                  </p>
                )}
              </div>
              <Field label="Postcode" value={draft.postcode} onChange={(e) => set("postcode", e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="postal-code" placeholder="2150" error={errors.postcode} />
            </div>
            <Field
              label="Areas you cover (optional)"
              value={draft.coverage}
              onChange={(e) => set("coverage", e.target.value)}
              maxLength={500}
              placeholder="e.g. Sydney, Parramatta, Blacktown"
              hint="Suburbs, cities or states where you offer this."
              error={errors.coverage}
            />
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="space-y-4">
          <p className="text-muted">Check everything, then publish. You can change the price, days, area and photos later.</p>
          <dl className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white text-sm">
            <Summary label="Title" value={draft.title} onEdit={() => setStep(0)} />
            <Summary label="Category" value={`${draft.category}, ${draft.serviceType}`} onEdit={() => setStep(0)} />
            <Summary label="Photos" value={`${photos.length} ${photos.length === 1 ? "photo" : "photos"}`} onEdit={() => setStep(1)} />
            <Summary label="Description" value={draft.description} onEdit={() => setStep(2)} clamp />
            <Summary label="Price" value={draft.pricingType === "FREE" ? "Free" : `$${Number(draft.rate).toFixed(2)} AUD`} onEdit={() => setStep(3)} />
            <Summary label="Available" value={formatAvailabilityDays(draft.days.join(","))} onEdit={() => setStep(3)} />
            <Summary
              label="Location"
              value={`${draft.suburb}, ${stateName(draft.state)} ${draft.postcode}${draft.coverage ? `. Covers ${draft.coverage}` : ""}`}
              onEdit={() => setStep(3)}
            />
          </dl>
          <p className="text-xs text-muted">
            The title, category and description cannot be changed after publishing.{" "}
            <Link href="/terms/listers" target="_blank" className="underline underline-offset-2">
              Community rules
            </Link>{" "}
            apply to every listing.
          </p>
        </section>
      )}

      {serverError && <Alert tone="error">{serverError}</Alert>}

      <div className="flex gap-2">
        {step > 0 && (
          <Button variant="secondary" size="lg" onClick={back} disabled={create.isPending}>
            Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button size="lg" onClick={next} className="flex-1">
            Continue
          </Button>
        ) : (
          <Button size="lg" onClick={publish} disabled={create.isPending} className="flex-1">
            {create.isPending ? "Publishing" : "Publish listing"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Summary({ label, value, onEdit, clamp }: { label: string; value: string; onEdit: () => void; clamp?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={clamp ? "line-clamp-3 font-medium" : "font-medium"}>{value}</dd>
      </div>
      <button type="button" onClick={onEdit} className="shrink-0 text-xs font-semibold underline underline-offset-4">
        Edit
      </button>
    </div>
  );
}
