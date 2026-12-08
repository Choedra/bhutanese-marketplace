import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupScreen } from "@/src/auth/SignupScreen";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <Suspense>
      <SignupScreen />
    </Suspense>
  );
}
