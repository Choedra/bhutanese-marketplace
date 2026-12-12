"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Megaphone } from "lucide-react";
import { assetUrl } from "@/src/market/format";
import { getPublicAds, type Advertisement } from "./api";
import { adDescriptionPreview } from "./description";
export function HomeAdvertisements() {
  const ads = useQuery({
    queryKey: ["home-advertisements"],
    queryFn: ({ signal }) => getPublicAds(signal),
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });
  if (!ads.data?.length) return null;
  return (
    <AdCarousel
      key={ads.data.map((a) => a.id + ":" + a.version).join(",")}
      ads={ads.data}
    />
  );
}
function AdCarousel({ ads }: { ads: Advertisement[] }) {
  const [index, setIndex] = useState(0);
  const ad = ads[index];
  return (
    <section
      aria-label="Marketplace advertisements"
      className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Megaphone className="h-4 w-4" aria-hidden="true" />
          Advertisement
        </p>
        {ads.length > 1 && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <button
              aria-label="Previous advertisement"
              onClick={() => setIndex((index - 1 + ads.length) % ads.length)}
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-wash"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span aria-live="polite">
              {index + 1} / {ads.length}
            </span>
            <button
              aria-label="Next advertisement"
              onClick={() => setIndex((index + 1) % ads.length)}
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-wash"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      <div
        className={`grid items-center ${ad.images.length ? "md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""}`}
      >
        <AdGallery key={ad.id} ad={ad} />
        <div className="flex min-w-0 flex-col justify-center gap-3 p-5 sm:p-7">
          <h2 className="break-words text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
            {ad.title}
          </h2>
          {ad.description && (
            <AdDescription key={ad.id} description={ad.description} />
          )}
        </div>
      </div>
      {ads.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2 border-t border-line px-4 py-3">
          {ads.map((item, i) => (
            <button
              key={item.id}
              aria-label={`Show advertisement ${i + 1}: ${item.title}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
              className={`h-3 w-3 rounded-full ${i === index ? "bg-ink" : "bg-line-strong"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
function AdGallery({ ad }: { ad: Advertisement }) {
  const [photo, setPhoto] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  if (!ad.images.length) return null;
  const image = ad.images[photo];
  return (
    <div className="min-w-0 self-start border-b border-line bg-wash p-3 sm:p-4 md:border-b-0 md:border-r">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-white">
        {failed !== image.id ? (
          <Image
            src={assetUrl(image.imageUrl)!}
            fill
            sizes="(max-width:768px) 100vw, 45vw"
            alt={`${ad.title} — photo ${photo + 1}`}
            className="object-contain p-2"
            onError={() => setFailed(image.id)}
          />
        ) : (
          <div className="grid h-full min-h-48 place-items-center text-sm text-muted">
            Photo unavailable
          </div>
        )}
      </div>
      {ad.images.length > 1 && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label="Previous advertisement photo"
            onClick={() =>
              setPhoto((photo - 1 + ad.images.length) % ad.images.length)
            }
            className="grid h-9 w-9 place-items-center rounded-full bg-white shadow"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium shadow">
            Photo {photo + 1} of {ad.images.length}
          </span>
          <button
            type="button"
            aria-label="Next advertisement photo"
            onClick={() => setPhoto((photo + 1) % ad.images.length)}
            className="grid h-9 w-9 place-items-center rounded-full bg-white shadow"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function AdDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const fullText = description.trim();
  const preview = adDescriptionPreview(fullText);
  const canExpand = preview.length < fullText.length;
  return (
    <div>
      <p
        id={id}
        className="whitespace-pre-wrap break-words text-sm leading-6 text-muted [overflow-wrap:anywhere]"
      >
        {expanded ? fullText : preview}
        {canExpand && !expanded ? "…" : ""}
      </p>
      {canExpand && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {expanded ? "Read less" : "Read more…"}
        </button>
      )}
    </div>
  );
}
