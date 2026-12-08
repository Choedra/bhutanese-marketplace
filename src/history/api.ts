import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

export interface Availment {
  availmentId: string;
  listingId: string;
  listingTitle: string;
  listingStatus: string;
  buyerUserId: string;
  buyerName: string;
  listerName: string;
  availedAt: string;
  alreadyReviewed: boolean;
}

export interface AvailmentPage {
  availments: Availment[];
  currentPage: number;
  totalPages: number;
  hasNext: boolean;
}

export async function getHistory(page: number): Promise<AvailmentPage> {
  const response = await apiFetch(`/api/v1/service-availments/me?page=${page}&size=10`, { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not load your history."));
  return response.json();
}

export async function sendReviewRequest(listingId: string, buyerUserId: string): Promise<{ message: string }> {
  const response = await apiFetch(`/api/v1/listings/${listingId}/review-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ buyerUserId }),
  });
  if (!response.ok) throw new Error(await readApiError(response, "Could not send the review request."));
  return response.json();
}

export async function submitReview(listingId: string, data: { rating: number; comment: string; tags: string[] }) {
  const response = await apiFetch(`/api/v1/listings/${listingId}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error(await readApiError(response, "Could not submit your review."));
  return response.json();
}
