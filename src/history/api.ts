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

export interface Buyer {
  userId: string;
  firstName: string;
  lastName: string;
  alreadyReviewed: boolean;
  requestPending: boolean;
  whatsappContacted?: boolean;
  email?: string | null;
}

export async function searchBuyers(listingId: string, query: string, signal?: AbortSignal): Promise<Buyer[]> {
  const params = new URLSearchParams({ query, page: "1", size: "10" });
  const response = await apiFetch(`/api/v1/listings/${listingId}/review-requests/buyers/search?${params}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Search failed."));
  const data: { buyers?: Buyer[] } = await response.json();
  return data.buyers ?? [];
}

/** Records the service in both accounts' history, then emails the buyer a review invitation. */
export async function markDone(listingId: string, buyerUserId: string): Promise<string> {
  const mark = await apiFetch(`/api/v1/listings/${listingId}/availments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ buyerUserId }),
  });
  if (!mark.ok) throw new Error(await readApiError(mark, "Could not mark the service as done."));
  const record: { alreadyReviewed?: boolean } = await mark.json();
  if (record.alreadyReviewed) return "Marked as done. This buyer has already reviewed it.";
  try {
    await sendReviewRequest(listingId, buyerUserId);
  } catch (error) {
    throw new Error(
      `Saved in both histories, but the review invitation was not sent. ${error instanceof Error ? error.message : ""}`.trim(),
    );
  }
  return "Marked as done, and the buyer was invited to leave a review.";
}

/**
 * Records that a buyer contacted this listing's lister on WhatsApp. The backend uses it to let the
 * buyer review the service, and shows the lister who contacted them when asking for reviews.
 * Recorded once per buyer and listing; repeat calls do nothing.
 */
export async function recordWhatsAppContact(listingId: string): Promise<void> {
  const response = await apiFetch(`/api/v1/listings/${listingId}/review-contact`, { method: "POST", keepalive: true });
  if (!response.ok) throw new Error(await readApiError(response, "Could not record the contact."));
}

export interface ReviewEligibility {
  listingId: string;
  canReview: boolean;
  whatsappContacted: boolean;
  invited: boolean;
  reviewAlreadyExists: boolean;
  message: string;
}

/** Whether a buyer may review this listing: after contacting the lister, an invitation, or a service marked done. */
export async function getReviewEligibility(listingId: string): Promise<ReviewEligibility> {
  const response = await apiFetch(`/api/v1/listings/${listingId}/review-eligibility`, { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not check whether you can review this."));
  return response.json();
}

export interface ReviewInvitation {
  requestId: string;
  listingId: string;
  listingTitle: string;
}

/** The invitation a review email links to. The backend refuses expired ones and ones for another buyer, with a clear message. */
export async function getReviewInvitation(requestId: string): Promise<ReviewInvitation> {
  const response = await apiFetch(`/api/v1/review-requests/${encodeURIComponent(requestId)}`, { cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, "Could not open this review invitation."));
  return response.json();
}
