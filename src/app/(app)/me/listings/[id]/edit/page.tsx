import type { Metadata } from "next";
import { EditListingScreen } from "@/src/post/EditListingScreen";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditListingScreen id={id} />;
}
