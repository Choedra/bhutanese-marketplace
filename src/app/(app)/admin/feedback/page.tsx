import type { Metadata } from "next";
import { FeedbackAdminScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Feedback inbox" };

export default function Page() {
  return <FeedbackAdminScreen />;
}
