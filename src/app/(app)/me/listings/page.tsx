import type { Metadata } from "next";
import { MyListingsScreen } from "@/src/post/MyListingsScreen";

export const metadata: Metadata = { title: "My listings" };

export default function MyListingsPage() {
  return <MyListingsScreen />;
}
