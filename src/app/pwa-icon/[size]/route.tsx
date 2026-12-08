import { brandIcon } from "@/src/lib/brandIcon";

const SIZES = [192, 512];

export function generateStaticParams() {
  return SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const value = Number(size);
  if (!SIZES.includes(value)) return new Response("Not found", { status: 404 });
  return brandIcon(value);
}
