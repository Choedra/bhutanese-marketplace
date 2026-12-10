import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

async function call<T>(path: string, fallback: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`/api/v1${path}`, { cache: "no-store", ...options });
  if (!response.ok) throw new Error(await readApiError(response, fallback));
  return response.json();
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export type Decision = "APPROVE" | "REJECT";

export interface Paged<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  hasNext: boolean;
}

// Overview

export interface Overview {
  totalUsers: number;
  activeUsers: number;
  newUsersLast7Days: number;
  totalListings: number;
  activeListings: number;
  newListingsLast7Days: number;
  pendingReviewCount: number;
  pendingVouchWithdrawalCount: number;
  pendingScamReportCount: number;
  pendingAppealCount: number;
  unresolvedFeedbackCount: number;
}
export const getOverview = () => call<Overview>("/admin/dashboard", "Could not load the overview.");

// Cases: one API for withdrawals, scam reports, both kinds of appeal, and feedback.

export type CaseKind = "withdrawals" | "scam-reports" | "scam-appeals" | "vouch-appeals" | "feedback";

export interface CaseRow {
  id: string;
  kind: CaseKind;
  status: string;
  submittedAt: string;
  moderatedAt: string | null;
  /** Who submitted it: the buyer, reporter, appellant or feedback sender. */
  person: string | null;
  email: string | null;
  personId: string | null;
  lister: string | null;
  listerId: string | null;
  reason: string | null;
  details: string | null;
  decisionReason: string | null;
  moderator: string | null;
  listingId: string | null;
  listingTitle: string | null;
  sourceReportId: string | null;
  photoUrl: string | null;
}

export interface CasePage {
  rows: CaseRow[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
  /** Count of cases per status, for the filter chips. */
  totals: Record<string, number>;
}

export interface CaseFilters {
  status: string;
  from: string;
  to: string;
  page: number;
}

function caseParams({ status, from, to, page }: CaseFilters) {
  const params = new URLSearchParams({ status, page: String(page), size: "20" });
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return params;
}

export const getCases = (kind: CaseKind, filters: CaseFilters, signal?: AbortSignal) =>
  call<CasePage>(`/admin/cases/${kind}?${caseParams(filters)}`, "Could not load cases.", { signal });

/** Every matching case across all pages (up to 10,000), as a CSV or an Excel file with photos. */
export async function exportCases(kind: CaseKind, filters: CaseFilters, format: "csv" | "xlsx"): Promise<{ blob: Blob; name: string }> {
  const response = await apiFetch(`/api/v1/admin/cases/${kind}/export?${caseParams(filters)}&format=${format}`);
  if (!response.ok) throw new Error(await readApiError(response, "Export failed."));
  return { blob: await response.blob(), name: `${kind}-${filters.from || "all"}-${filters.to || "today"}.${format}` };
}

/** Saves a decision. Feedback takes a new status; everything else is approve or reject. */
export function decideCase(row: CaseRow, choice: string, reason: string) {
  const fallback = "Could not save your decision.";
  switch (row.kind) {
    case "feedback":
      return call<unknown>(`/admin/feedback/${encodeURIComponent(row.id)}/status`, fallback, send("PATCH", { status: choice, reason }));
    case "withdrawals":
      return call<unknown>(`/vouch-requests/${row.id}/moderate`, fallback, send("POST", { action: choice, reason }));
    case "vouch-appeals":
      return call<unknown>(`/admin/vouch-appeals/${row.id}/moderate`, fallback, send("POST", { action: choice, reason }));
    case "scam-reports":
      return call<unknown>(`/admin/lister-scam/reports/${row.id}/moderate`, fallback, send("POST", { action: choice, reason }));
    case "scam-appeals":
      return call<unknown>(`/admin/lister-scam/appeals/${row.id}/moderate`, fallback, send("POST", { action: choice, reason }));
  }
}

export interface StatusChange {
  previousStatus?: string;
  status: string;
  appealReason?: string;
  reason: string;
  changedAt: string;
  admin: string;
}
export const getCaseHistory = (kind: "feedback" | "vouch-appeals", id: string) =>
  call<StatusChange[]>(`/admin/cases/${kind}/${id}/history`, "Could not load the history.");

export const getServiceDetails = (listingId: string) =>
  call<Record<string, unknown>>(`/admin/cases/service/${listingId}`, "Could not load the service.");

export interface ReporterSummary {
  reporterName: string;
  totalReports: number;
  pendingReports: number;
  approvedReports: number;
  rejectedReports: number;
}
export const getReporterSummary = (reporterId: string) =>
  call<ReporterSummary>(`/admin/lister-scam/reporters/${encodeURIComponent(reporterId)}/history?page=1&size=1`, "Could not load the reporter's history.");

export interface WithdrawalEntry {
  withdrawalRequestId: string;
  buyerName: string;
  buyerEmail: string | null;
  buyerPhoneNumber: string | null;
  reason: string;
  status: string;
  vouchedAt: string;
  requestedAt: string;
  moderatedAt: string | null;
  adminReason: string | null;
}

export interface ListerWithdrawalHistory {
  listerName: string;
  totalRequests: number;
  uniqueRequesters: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  firstRequestedAt: string | null;
  lastRequestedAt: string | null;
  history: { requests: WithdrawalEntry[]; currentPage: number; totalPages: number; totalElements: number; hasNext: boolean };
}

export type WithdrawalFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

/** Pages count from 1 on this endpoint. */
export const getListerWithdrawalHistory = (listerId: string, page: number, status: WithdrawalFilter) =>
  call<ListerWithdrawalHistory>(
    `/admin/vouch-withdrawals/listers/${encodeURIComponent(listerId)}/history?${new URLSearchParams({ page: String(page), size: "5", status })}`,
    "Could not load the lister's history.",
  );

export async function getFeedbackImage(id: string): Promise<Blob> {
  const response = await apiFetch(`/api/v1/admin/feedback/${encodeURIComponent(id)}/image`);
  if (!response.ok) throw new Error(await readApiError(response, "Could not load the screenshot."));
  return response.blob();
}

// Reviews have their own endpoint and are not part of the case API.

export interface AdminReview {
  reviewId: string;
  listingTitle: string;
  reviewerName: string;
  rating: number;
  comment: string;
  tags: string[];
  status: string;
  submittedAt: string;
}
export async function getReviews(page: number): Promise<Paged<AdminReview>> {
  const raw = await call<{ reviews: AdminReview[]; currentPage: number; totalPages: number; totalElements: number }>(
    `/admin/reviews?page=${page}&size=10`,
    "Could not load reviews.",
  );
  return {
    items: raw.reviews ?? [],
    page: raw.currentPage,
    totalPages: raw.totalPages,
    total: raw.totalElements,
    hasNext: raw.currentPage < raw.totalPages,
  };
}
export const decideReview = (id: string, action: Decision, reason: string) =>
  call<unknown>(`/admin/reviews/${id}/approveOrReject`, "Could not save your decision.", send("POST", { action, reason }));

// Dashboard analytics

export interface VisitDay {
  /** YYYY-MM-DD, UTC. */
  date: string;
  visits: number;
  cumulative: number;
}

export interface VisitAnalytics {
  timezone: string;
  days: VisitDay[];
  /** Visits ever recorded. */
  total: number;
  /** Visits within the requested days. */
  periodTotal: number;
}

/** Unique visitors per day (one per browser per day), for the last `days` days (7 to 366). */
export const getVisits = (days: number) =>
  call<VisitAnalytics>(`/admin/website-visits?days=${days}`, "Could not load website visits.");

export interface FeedbackAnalytics {
  newThisWeek: number;
  fromListersPercent: number;
  fromBrowsingUsersPercent: number;
  easyMicroFeedbackPercent30Days: number;
  unresolvedCount: number;
  recurringThemes: Array<{ themeKey: string; themeLabel: string; count: number }>;
}

export const getFeedbackAnalytics = () =>
  call<FeedbackAnalytics>("/admin/feedback/dashboard", "Could not load feedback analytics.");
