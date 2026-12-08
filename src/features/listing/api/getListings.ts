import type { ListingsResponse } from "../types/listing";
import { publicFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

export async function getListings(
  page = 1,
  size = 10,
): Promise<ListingsResponse> {
  const res = await publicFetch(`/api/v1/listings?page=${page}&size=${size}`, {
    method: "GET",
  });

  if (!res.ok) {
    throw new Error(await readApiError(res, "Failed to fetch listings"));
  }

  return res.json();
}
