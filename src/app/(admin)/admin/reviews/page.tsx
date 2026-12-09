import type { Metadata } from "next";
import { ReviewsScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Review moderation" };

export default function Page() {
  return <ReviewsScreen />;
}
