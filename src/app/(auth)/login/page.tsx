import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginScreen } from "@/src/auth/LoginScreen";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
