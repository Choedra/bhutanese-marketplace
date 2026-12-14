"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { assetUrl } from "@/src/market/format";
import { getPublicAds, type Advertisement } from "./api";
import { adDescriptionPreview } from "./description";
import { SwipeCarousel } from "./SwipeCarousel";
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
  return (
    <SwipeCarousel
      label="Marketplace advertisements"
      autoRotate
      className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white"
      header={
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Megaphone className="h-4 w-4" aria-hidden="true" />
          Advertisement
        </p>
      }
      slides={ads.map((ad) => (
        <div
          key={ad.id}
          className={`grid items-center ${ad.images.length ? "md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""}`}
        >
          <AdGallery ad={ad} />
          <div className="flex min-w-0 flex-col justify-center gap-3 p-5 sm:p-7">
            <h2 className="break-words text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
              {ad.title}
            </h2>
            {ad.description && <AdDescription description={ad.description} />}
          </div>
        </div>
      ))}
    />
  );
}
function AdGallery({ ad }: { ad: Advertisement }) {
  if (!ad.images.length) return null;
  return (
    <div className="min-w-0 self-start border-b border-line bg-wash p-3 sm:p-4 md:border-b-0 md:border-r">
      <SwipeCarousel
        label={`Photos for ${ad.title}`}
        slides={ad.images.map((image, i) => (
          <AdPhoto
            key={image.id}
            image={image}
            title={ad.title}
            number={i + 1}
          />
        ))}
      />
    </div>
  );
}
function AdPhoto({
  image,
  title,
  number,
}: {
  image: Advertisement["images"][number];
  title: string;
  number: number;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-white">
      {!failed ? (
        <Image
          src={assetUrl(image.imageUrl)!}
          fill
          sizes="(max-width:768px) 100vw, 45vw"
          alt={`${title} — photo ${number}`}
          draggable={false}
          className="object-contain p-2"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="grid h-full place-items-center text-sm text-muted">
          Photo unavailable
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
