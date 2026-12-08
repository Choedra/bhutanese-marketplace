import type { Metadata } from "next";
import { RequestsScreen } from "@/src/vouches/RequestsScreen";

export const metadata: Metadata = { title: "Requests" };

export default function Page() {
  return <RequestsScreen />;
}
