import type { Metadata } from "next";
import { AccountScreen } from "@/src/restrictions/AccountScreen";

export const metadata: Metadata = { title: "Account status" };

export default function Page() {
  return <AccountScreen />;
}
