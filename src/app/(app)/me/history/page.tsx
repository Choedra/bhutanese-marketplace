import type { Metadata } from "next";
import { HistoryScreen } from "@/src/history/HistoryScreen";

export const metadata: Metadata = { title: "Service history" };

export default function Page() {
  return <HistoryScreen />;
}
