import type { Metadata } from "next";
import { VouchRecoveryScreen } from "@/src/auth/VouchRecoveryScreen";

export const metadata: Metadata = {
  title: "Get your vouches back",
  robots: { index: false, follow: false },
};

export default function VouchRecoveryPage() {
  return <VouchRecoveryScreen />;
}
