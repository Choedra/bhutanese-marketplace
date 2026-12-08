import type { Metadata } from "next";
import { MeScreen } from "@/src/me/MeScreen";

export const metadata: Metadata = { title: "Me" };

export default function MePage() {
  return <MeScreen />;
}
