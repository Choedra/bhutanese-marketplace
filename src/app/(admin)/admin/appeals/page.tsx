import type { Metadata } from "next";
import { AppealsScreen } from "@/src/admin/screens";

export const metadata: Metadata = { title: "Appeals" };

export default async function Page({searchParams}: {searchParams: Promise<{type?:string}>}) {
  const type=(await searchParams).type;
  return <AppealsScreen initialKind={type === "vouch-appeals" ? "vouch-appeals" : "scam-appeals"} />;
}
