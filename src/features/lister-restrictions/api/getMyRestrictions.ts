import { apiFetch } from "@/src/lib/api/client";
import type { ListerRestriction } from "../types/listerRestriction";
import { readApiError } from "@/src/lib/api/readApiError";

export async function getMyRestrictions(): Promise<ListerRestriction> {
  const response = await apiFetch("/api/v1/lister-restrictions/me");

  if (!response.ok) {
    throw new Error(await readApiError(response, `Failed to fetch account restrictions (${response.status})`));
  }

  return (await response.json()) as ListerRestriction;
}
