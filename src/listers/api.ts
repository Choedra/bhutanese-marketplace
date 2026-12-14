import { apiFetch, publicFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
import type { ListingSearchResult } from "@/src/features/listing/types/listing";
export interface PublicLister {
  id: string;
  name: string;
  bio: string | null;
  location: string | null;
  state: string | null;
  profileImageUrl: string | null;
  email: string | null;
  phoneNumber: string | null;
  memberSince: string;
  activeVouches: number;
  listings: {
    listings: ListingSearchResult[];
    totalElements: number;
    totalPages: number;
    currentPage: number;
    hasNext: boolean;
  };
}
export async function getPublicLister(
  id: string,
  page = 1,
  signal?: AbortSignal,
  member = false,
): Promise<PublicLister> {
  const response = await (member ? apiFetch : publicFetch)(
    `${member ? "/api/v1/listers/" : "/api/v1/public/listers/"}${encodeURIComponent(id)}${member ? "/profile" : ""}?page=${page}&size=12`,
    { cache: "no-store", signal },
  );
  if (!response.ok)
    throw new Error(
      await readApiError(response, "This lister profile is unavailable."),
    );
  return response.json();
}
