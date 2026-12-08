import type { Metadata } from "next";
import { ReportsScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Scam reports" };

export default function Page() {
  return <ReportsScreen />;
}
