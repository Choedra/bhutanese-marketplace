import type { Metadata } from "next";
import { ForgotScreen } from "@/src/auth/PasswordScreens";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return <ForgotScreen />;
}
