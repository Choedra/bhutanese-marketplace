import type { Metadata } from "next";
import { Suspense } from "react";
import { VouchAppealScreen } from "@/src/auth/VouchAppealScreen";

export const metadata: Metadata = {
  title: "Vouch appeal",
  robots: { index: false, follow: false },
  // The page URL carries a private token; never send it to other sites.
  referrer: "no-referrer",
};

export default function VouchAppealPage() {
  return (
    <Suspense>
      <VouchAppealScreen />
    </Suspense>
  );
}
