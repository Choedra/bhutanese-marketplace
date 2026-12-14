"use client";
import Image from "next/image";
import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/src/ui";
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
/** Each advert's words rise in, one after another, whenever it becomes the current advert. */
const RISE =
  "group-data-[active=true]/slide:animate-[ad-rise_700ms_cubic-bezier(0.2,0.7,0.2,1)_both]";
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

function AdCarousel({ ads }: { ads: Advertisement[] }) {
  const several = ads.length > 1;
  return (
    <SwipeCarousel
      label="Sponsored"
      autoRotate
      variant="banner"
      className="animate-[ad-enter_800ms_cubic-bezier(0.2,0.7,0.2,1)_both] overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] transition-shadow duration-500 hover:shadow-[0_1px_2px_rgb(0_0_0/0.04),0_20px_40px_-16px_rgb(0_0_0/0.2)]"
      slides={ads.map((ad) => (
        <article
          key={ad.id}
          className={`grid md:min-h-72 ${ad.images.length ? "md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : "bg-[radial-gradient(120%_140%_at_0%_0%,var(--color-trust-tint),transparent_60%)]"}`}
        >
          <AdMedia ad={ad} />
          <div
            className={`flex min-w-0 flex-col justify-center gap-3 p-5 sm:p-8 ${several ? "pb-12 sm:pb-24" : ""}`}
          >
            <SponsoredLabel className={`self-start ${RISE}`} style={delay(80)} />
            <h2
              className={`text-balance break-words text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl ${RISE}`}
              style={delay(160)}
            >
              {ad.title}
            </h2>
            {ad.description && (
              <div className={RISE} style={delay(260)}>
                <AdDescription description={ad.description} />
              </div>
            )}
            {ad.actionUrl && ad.actionLabel && (
              <ButtonLink
                href={ad.actionUrl}
                className={`group/cta mt-1 self-start ${RISE}`}
                style={delay(360)}
                {...(/^https?:/.test(ad.actionUrl)
                  ? { target: "_blank", rel: "noopener noreferrer sponsored" }
                  : {})}
              >
                {ad.actionLabel}
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5"
                  aria-hidden="true"
                />
              </ButtonLink>
            )}
          </div>
        </article>
      ))}
    />
  );
}

function SponsoredLabel({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      style={style}
      className={`inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted ring-1 ring-line ${className}`}
    >
      Sponsored
    </span>
  );
}

/**
 * The photo sits on a slowly drifting, blurred copy of itself, so posters are never cropped or
 * boxed in. With a mouse, the poster tilts towards the pointer and a soft light follows it.
 */
function AdMedia({ ad }: { ad: Advertisement }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!ad.images.length) return null;

  function tilt(event: PointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (
      !node ||
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    node.style.setProperty("--ad-ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
    node.style.setProperty("--ad-rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
    node.style.setProperty("--ad-mx", `${(x * 100).toFixed(1)}%`);
    node.style.setProperty("--ad-my", `${(y * 100).toFixed(1)}%`);
  }
  function settle() {
    const node = ref.current;
    if (!node) return;
    for (const name of ["--ad-rx", "--ad-ry"]) node.style.setProperty(name, "0deg");
  }

  return (
    <div
      ref={ref}
      onPointerMove={tilt}
      onPointerLeave={settle}
      className="group/media relative min-w-0 overflow-hidden bg-wash"
    >
      {ad.images.length > 1 ? (
        <SwipeCarousel
          label={`Photos for ${ad.title}`}
          variant="overlay"
          slides={ad.images.map((image, i) => (
            <AdPhoto key={image.id} image={image} title={ad.title} number={i + 1} />
          ))}
        />
      ) : (
        <AdPhoto image={ad.images[0]} title={ad.title} number={1} />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/media:opacity-100"
        style={{
          background:
            "radial-gradient(circle at var(--ad-mx, 50%) var(--ad-my, 50%), rgb(255 255 255 / 0.28), transparent 45%)",
        }}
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
  const src = assetUrl(image.imageUrl)!;
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden md:aspect-auto md:h-full md:min-h-72">
      {!failed ? (
        <>
          <Image
            src={src}
            fill
            sizes="(max-width:768px) 100vw, 45vw"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="scale-110 animate-[ad-drift_18s_ease-in-out_infinite_alternate] object-cover opacity-60 blur-2xl"
          />
          {/* Settles in when its advert arrives, then floats; the innermost layer tilts. */}
          <div className="absolute inset-0 group-data-[active=true]/slide:animate-[ad-pop_900ms_cubic-bezier(0.2,0.7,0.2,1)_both]">
            <div className="absolute inset-0 animate-[ad-float_4s_ease-in-out_infinite_alternate]">
              <div
                className="absolute inset-0 transition-transform duration-300 ease-out"
                style={{
                  transform:
                    "perspective(1000px) rotateX(var(--ad-rx, 0deg)) rotateY(var(--ad-ry, 0deg))",
                }}
              >
                <Image
                  src={src}
                  fill
                  sizes="(max-width:768px) 100vw, 45vw"
                  alt={`${title}, photo ${number}`}
                  draggable={false}
                  className="object-contain p-3 drop-shadow-xl sm:p-6"
                  onError={() => setFailed(true)}
                />
              </div>
            </div>
          </div>
        </>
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
