import type { Metadata } from "next";
import { InsightsScreen } from "@/src/insights/InsightsScreen";

export const metadata: Metadata = { title: "Insights" };

export default function Page() {
  return <InsightsScreen />;
}
