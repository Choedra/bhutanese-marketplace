import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchScreen } from "@/src/market/SearchScreen";
import { ListingGridSkeleton } from "@/src/market/ListingCard";

export const metadata: Metadata = {
  title: "Browse listings",
};

export default function SearchPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<ListingGridSkeleton />}>
      <SearchScreen />
    </Suspense>
  );
}
