import type { Metadata } from "next";
import { FeedbackScreen } from "@/src/feedback/FeedbackScreen";

export const metadata: Metadata = { title: "Send feedback" };

export default function Page() {
  return <FeedbackScreen />;
}
