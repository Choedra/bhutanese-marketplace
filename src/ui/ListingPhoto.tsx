import Image from "next/image";
import { assetUrl } from "@/src/market/format";
import { cn } from "./cn";

/**
 * A listing photo, resized by Next.js to the size it is shown at. Cards download a small copy
 * (tens of KB) instead of the lister's full upload (often several MB from a phone camera).
 * Fills its parent, which must be `relative` and have a size or aspect ratio.
 *
 * `sizes` tells the browser how wide the photo is shown, so it picks the right copy.
 */
export function ListingPhoto({
  src,
  alt = "",
  sizes,
  eager,
  className,
}: {
  src: string;
  alt?: string;
  sizes: string;
  /** Load straight away and first (the first photo on a listing page). Everything else loads as it scrolls in. */
  eager?: boolean;
  className?: string;
}) {
  const url = assetUrl(src);
  if (!url) return null;
  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      // The main photo is usually the largest thing on screen: fetch it before scripts and other photos.
      fetchPriority={eager ? "high" : undefined}
      className={cn("object-cover", className)}
    />
  );
}

/** Card widths: 2 per row on phones, 3 on tablets, 4 from `lg` up (about 270px in the 6xl column). */
export const CARD_SIZES = "(min-width: 1024px) 270px, (min-width: 768px) 33vw, 50vw";
