"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/src/ui";
import { AdminPage } from "./AdminPage";
import { decideReview, getReviews, type AdminReview, type CaseKind } from "./api";
import { CaseList } from "./CaseList";
import { Detail, Queue, when } from "./Queue";

export function ReportsScreen() {
  return (
    <AdminPage title="Scam reports" description="Reports about listers. Upholding a report restricts the lister.">
      <CaseList kind="scam-reports" />
    </AdminPage>
  );
}

export function WithdrawalsScreen() {
  return (
    <AdminPage title="Vouch withdrawals" description="Buyers asking to take back a vouch.">
      <CaseList kind="withdrawals" />
    </AdminPage>
  );
}

export function FeedbackAdminScreen() {
  return (
    <AdminPage title="Feedback" description="What members have told us.">
      <CaseList kind="feedback" />
    </AdminPage>
  );
}

const APPEAL_KINDS: Array<{ kind: CaseKind; label: string; hint: string }> = [
  { kind: "scam-appeals", label: "Restriction appeals", hint: "Listers asking for a scam restriction to be lifted." },
  { kind: "vouch-appeals", label: "Vouch appeals", hint: "Members who lost their vouches asking to be let back in." },
];

export function AppealsScreen({initialKind = "scam-appeals"}: {initialKind?: "scam-appeals" | "vouch-appeals"}) {
  const [kind, setKind] = useState<CaseKind>(initialKind);
  const current = APPEAL_KINDS.find((item) => item.kind === kind) ?? APPEAL_KINDS[0];
  return (
    <AdminPage title="Appeals" description={current.hint}>
      <div role="tablist" aria-label="Appeal type" className="grid grid-cols-2 gap-1 rounded-xl bg-wash p-1">
        {APPEAL_KINDS.map((item) => (
          <button
            key={item.kind}
            type="button"
            role="tab"
            aria-selected={kind === item.kind}
            onClick={() => setKind(item.kind)}
            className={cn("min-h-10 rounded-lg text-sm font-medium", kind === item.kind ? "bg-white shadow-sm" : "text-muted")}
          >
            {item.label}
          </button>
        ))}
      </div>
      <CaseList key={kind} kind={kind} />
    </AdminPage>
  );
}

export function ReviewsScreen() {
  return (
    <AdminPage title="Reviews" description="Approve reviews before they appear on a listing.">
      <Queue<AdminReview>
        queryKey="reviews"
        load={(_filter, page) => getReviews(page)}
        id={(r) => r.reviewId}
        open={(r) => r.status === "PENDING"}
        decide={(r, action, reason) => decideReview(r.reviewId, action, reason)}
        empty="No reviews yet."
        approveLabel="Publish"
        rejectLabel="Reject"
        sheetTitle="Decide on this review"
        render={(r) => ({
          title: r.listingTitle,
          status: r.status,
          details: (
            <>
              <Detail label="Rating">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-ink" aria-hidden="true" /> {r.rating} out of 5
                </span>
              </Detail>
              <Detail label="Review">{r.comment}</Detail>
              {r.tags.length > 0 && <Detail label="Tags">{r.tags.join(", ")}</Detail>}
              <Detail label="From">
                {r.reviewerName}, {when(r.submittedAt)}
              </Detail>
            </>
          ),
        })}
      />
    </AdminPage>
  );
}
