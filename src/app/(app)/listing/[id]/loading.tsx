import { ListingSkeleton } from "@/src/market/ListingScreen";

/** Shown at once when a listing is opened, while the server loads it. */
export default function ListingLoading() {
  return <ListingSkeleton />;
}
