import { ImageOff } from "lucide-react";
import { ButtonLink, EmptyState } from "@/src/ui";

/** A removed or mistyped listing: a real 404, so search engines drop the page. */
export default function ListingNotFound() {
  return (
    <EmptyState
      icon={<ImageOff className="h-6 w-6" aria-hidden="true" />}
      title="Listing not found"
      body="It may have been removed or the link is wrong."
      action={<ButtonLink href="/search">Browse listings</ButtonLink>}
    />
  );
}
