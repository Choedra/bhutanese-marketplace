"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/src/session/useSession";
import { Button } from "@/src/ui";
import { cn } from "@/src/ui/cn";
import { useSavedIds, useToggleFavourite } from "./useFavourites";

/**
 * The heart. Signed-out visitors are sent to sign in and brought back here.
 * `overlay` sits on a listing photo; `button` matches the secondary buttons on the listing page.
 */
export function SaveButton({
  listingId,
  listingTitle,
  look = "overlay",
  label = false,
  block,
  className,
}: {
  listingId: string;
  listingTitle: string;
  look?: "overlay" | "button";
  /** Show "Save" / "Saved" next to the heart. */
  label?: boolean;
  /** Fill the width (listing page side panel). */
  block?: boolean;
  className?: string;
}) {
  const { ready, signedIn } = useSession();
  const { saved } = useSavedIds();
  const toggle = useToggleFavourite();
  const router = useRouter();
  const pathname = usePathname();
  const isSaved = saved.has(listingId);
  // Counts taps that saved the listing. Used as a key, so each save replays the pop and the burst.
  const [pops, setPops] = useState(0);
  const popping = pops > 0 && isSaved;

  function onClick() {
    if (!ready) return;
    if (!signedIn) {
      router.push(`/sign-in?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!isSaved) setPops((n) => n + 1);
    toggle.mutate({ listingId, save: !isSaved });
  }

  const heart = (
    <span key={popping ? pops : "still"} className="relative grid place-items-center">
      {popping && (
        <span className="pointer-events-none absolute inset-0 animate-heart-burst rounded-full border-2 border-rose-500" aria-hidden="true" />
      )}
      <Heart
        className={cn(
          "h-5 w-5 transition-[color,fill] duration-200",
          isSaved ? "fill-rose-600 text-rose-600" : "text-ink",
          popping && "animate-heart-pop",
        )}
        strokeWidth={2}
        aria-hidden="true"
      />
    </span>
  );
  const a11y = {
    "aria-pressed": signedIn ? isSaved : undefined,
    "aria-label": label ? undefined : `${isSaved ? "Remove" : "Save"} ${listingTitle}`,
  };

  if (look === "button") {
    return (
      <Button variant="secondary" size="lg" block={block} onClick={onClick} className={className} {...a11y}>
        {heart}
        {label && <span>{isSaved ? "Saved" : "Save"}</span>}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      {...a11y}
      className={cn(
        "group/save grid h-11 w-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className,
      )}
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-transform duration-150 group-active/save:scale-90">
        {heart}
      </span>
    </button>
  );
}
