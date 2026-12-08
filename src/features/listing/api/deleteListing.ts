import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

export async function deleteListing(listingId: string): Promise<void> {
  const response = await apiFetch(`/api/v1/listings/${listingId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, "Failed to delete listing"));
  }
}
