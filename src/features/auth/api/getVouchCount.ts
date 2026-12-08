import type { VouchCountResponse } from "../types/vouches";
import { readApiError } from "@/src/lib/api/readApiError";

export async function getVouchCount(
  userId: string,
): Promise<VouchCountResponse> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL ?? ""}/api/v1/vouch-requests/users/${userId}/vouch-count`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, "Failed to fetch vouch count"));
  }

  return res.json();
}
