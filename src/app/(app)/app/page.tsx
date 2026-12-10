import type { Metadata } from "next";
import { InstallScreen } from "@/src/install/InstallScreen";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Add Bhutanese Marketplace to your phone's home screen so it opens like an app. Step-by-step for iPhone and Android.",
  alternates: { canonical: "/app" },
};

export default function Page() {
  return <InstallScreen />;
}
