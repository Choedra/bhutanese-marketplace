import type { Metadata } from "next";
import { ProfileScreen } from "@/src/me/ProfileScreen";

export const metadata: Metadata = { title: "Profile and privacy" };

export default function ProfilePage() {
  return <ProfileScreen />;
}
