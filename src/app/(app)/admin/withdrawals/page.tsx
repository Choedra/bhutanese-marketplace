import type { Metadata } from "next";
import { WithdrawalsScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Vouch withdrawals" };

export default function Page() {
  return <WithdrawalsScreen />;
}
