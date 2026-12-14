import type { Metadata } from "next";
import { cache } from "react";
import { PublicListerScreen } from "@/src/listers/PublicListerScreen";
const load = cache(async (id: string) => {
  try {
    const origin =
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      process.env.BACKEND_ORIGIN ||
      "http://localhost:8080";
    const response = await fetch(
      `${origin.replace(/\/$/, "")}/api/v1/public/listers/${encodeURIComponent(id)}`,
      { cache: "no-store" },
    );
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
});
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await load(id);
  if (!p)
    return { title: "Lister profile", robots: { index: false, follow: false } };
  const title = `Services by ${p.name}`;
  const description = (
    p.bio || `Discover services offered by ${p.name} on Bhutanese Marketplace.`
  ).slice(0, 200);
  const origin =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.BACKEND_ORIGIN ||
    "http://localhost:8080";
  const image = p.profileImageUrl
    ? new URL(p.profileImageUrl, origin).href
    : "/opengraph-image";
  return {
    title,
    description,
    alternates: { canonical: `/listers/${id}` },
    openGraph: {
      title,
      description,
      type: "profile",
      url: `/listers/${id}`,
      images: [{ url: image }],
    },
    twitter: { card: "summary", title, description, images: [image] },
  };
}
export default async function Page({ params }: Props) {
  const { id } = await params;
  return <PublicListerScreen id={id} />;
}
