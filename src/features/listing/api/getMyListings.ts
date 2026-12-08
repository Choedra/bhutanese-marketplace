import { apiFetch } from "@/src/lib/api/client";
import type { MyListingsResponse } from "../types/listing";
import { readApiError } from "@/src/lib/api/readApiError";

export async function getMyListings(): Promise<MyListingsResponse> {
  const response = await apiFetch("/api/v1/listings/getMyListings");

  if (!response.ok) {
    throw new Error(await readApiError(response, "Failed to fetch listings"));
  }

  return response.json();
}
