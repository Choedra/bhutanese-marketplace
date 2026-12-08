import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetScreen } from "@/src/auth/PasswordScreens";

// The reset link carries a secret token, so keep it out of referrers and search.
export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPage() {
  return (
    <Suspense>
      <ResetScreen />
    </Suspense>
  );
}
