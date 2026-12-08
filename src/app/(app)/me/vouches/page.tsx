import type { Metadata } from "next";
import { VouchesScreen } from "@/src/vouches/VouchesScreen";

export const metadata: Metadata = { title: "Vouches" };

export default function Page() {
  return <VouchesScreen />;
}
