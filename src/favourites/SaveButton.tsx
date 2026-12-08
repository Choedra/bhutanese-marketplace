"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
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

  function onClick() {
    if (!ready) return;
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    toggle.mutate({ listingId, save: !isSaved });
  }

  const heart = (
    <Heart
      className={cn("h-5 w-5 transition-transform", isSaved ? "fill-rose-600 text-rose-600" : "text-ink", toggle.isPending && "scale-90")}
      strokeWidth={2}
      aria-hidden="true"
    />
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
        "grid h-11 w-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className,
      )}
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm">{heart}</span>
    </button>
  );
}
