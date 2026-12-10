import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

/** One person in a search result, for both "offer a vouch" (buyers) and "ask for a vouch" (listers). */
export interface Member {
  userId: string;
  name: string;
  profileImageUrl: string | null;
  location: string | null;
  email: string | null;
  alreadyVouched: boolean;
  requestPending: boolean;
  activeVouches?: number;
}

export interface GivenVouch {
  vouchId: string;
  listerUserId: string;
  listerName: string;
  vouchStatus: string;
  vouchedAt: string;
  withdrawalPending: boolean;
}

export interface IncomingRequest {
  requestId: string;
  requesterUserId: string;
  requesterFirstName: string;
  requesterLastName: string;
  message: string;
  status: string;
  requestedAt: string;
  respondedAt: string | null;
}

export interface VoucherProfile {
  userId: string;
  name: string;
  profileImageUrl: string | null;
  location: string | null;
  bio: string | null;
  email: string | null;
  phoneNumber: string | null;
}

export interface ReceivedVouch {
  vouchId: string;
  member: { userId: string; name: string; profileImageUrl: string | null; location: string | null };
  vouchedAt: string;
}

export interface SentRequest {
  requestId: string;
  memberName: string;
  profileImageUrl: string | null;
  status: string;
  requestedAt: string;
  respondedAt: string | null;
}

export interface Page<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  hasNext: boolean;
}

async function call<T>(path: string, fallback: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`/api/v1${path}`, { ...options, cache: "no-store" });
  if (!response.ok) throw new Error(await readApiError(response, fallback));
  return response.json();
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// Buyers
export const getGivenVouches = () =>
  call<{ totalVouchedUsers: number; vouches: GivenVouch[] }>("/vouch-requests/me/given-vouches", "Could not load your vouches.");

export const withdrawVouch = (vouchId: string, reason: string) =>
  call<{ message: string }>(`/vouch-requests/vouches/${vouchId}/withdraw`, "Could not send your withdrawal request.", json({ reason }));

export const getIncomingRequests = () =>
  call<IncomingRequest[]>("/vouch-requests/me/incoming", "Could not load vouch requests.");

export const respondToRequest = (userId: string, requestId: string, accept: boolean) =>
  call<unknown>(`/vouch-requests/users/${userId}/requests/${requestId}/respond`, "Could not send your answer.", json({ accept }));

export const searchListers = (query: string, signal?: AbortSignal) =>
  call<Member[]>(`/buyer/vouches/listers/search?${new URLSearchParams({ query })}`, "Search failed.", { signal });

export const offerVouch = (listerId: string) =>
  call<unknown>(`/buyer/vouches/listers/${encodeURIComponent(listerId)}`, "Could not give your vouch.", { method: "POST" });

// Listers. These two backend lists count pages from 0; the screens count from 1.
export const getReceivedVouches = (page: number) =>
  call<Page<ReceivedVouch>>(`/lister/vouches?page=${page - 1}`, "Could not load your vouches.");

/** Only works for a member who currently vouches for you; email and phone are null unless they made them public. */
export const getVoucherProfile = (memberId: string) =>
  call<VoucherProfile>(`/lister/vouches/members/${encodeURIComponent(memberId)}`, "Could not load this profile.");

export const getSentRequests = (page: number) =>
  call<Page<SentRequest>>(`/lister/vouches/requests?page=${page - 1}`, "Could not load your requests.");

export const searchMembers = (query: string, signal?: AbortSignal) =>
  call<Member[]>(`/lister/vouches/members/search?${new URLSearchParams({ query })}`, "Search failed.", { signal });

export const requestVouch = (targetUserId: string, message: string) =>
  call<unknown>("/lister/vouches/requests", "Could not send your request.", json({ targetUserId, message }));
