import type { Metadata } from "next";
import { AppealsScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Appeals" };

export default function Page() {
  return <AppealsScreen />;
}
