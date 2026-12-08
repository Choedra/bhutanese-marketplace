import type { Metadata } from "next";
import { SavedScreen } from "@/src/favourites/SavedScreen";

export const metadata: Metadata = { title: "Saved" };

export default function Page() {
  return <SavedScreen />;
}
