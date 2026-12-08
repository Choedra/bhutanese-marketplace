import type { Metadata } from "next";
import { OverviewScreen } from "@/src/admin/OverviewScreen";

export const metadata: Metadata = { title: "Admin" };

export default function Page() {
  return <OverviewScreen />;
}
