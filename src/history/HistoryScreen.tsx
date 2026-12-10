"use client";

import { History, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Badge, Button, ButtonLink, EmptyState } from "@/src/ui";
import { ListSkeleton, Pager, date } from "@/src/vouches/VouchesScreen";
import { MarkDoneSheet } from "./MarkDoneSheet";
import { ReviewSheet } from "./ReviewSheet";
import { getHistory, getReviewEligibility, getReviewInvitation, sendReviewRequest, type Availment } from "./api";

export function HistoryScreen() {
  return (
    <RequireAuth>
      <History_ />
    </RequireAuth>
  );
}

function History_() {
  const { user } = useSession();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<{ listingId: string; listingTitle: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [marking, setMarking] = useState(false);
  const buyer = user?.accessType === "BUYER";

  const [linkError, setLinkError] = useState("");
  useReviewInvitationLink(buyer, setReviewing, setNotice, setLinkError);

  const history = useQuery({ queryKey: ["service-history", page], queryFn: () => getHistory(page), retry: false });
  const invite = useMutation({
    mutationFn: (record: Availment) => sendReviewRequest(record.listingId, record.buyerUserId),
    onSuccess: (data) => setNotice(data.message),
  });

  const items = history.data?.availments ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Service history</h1>
          <p className="mt-1 text-sm text-muted">
            {buyer ? "Services listers have marked as done for you." : "Services you have marked as done for buyers."}
          </p>
        </div>
        {!buyer && (
          <Button onClick={() => setMarking(true)} className="shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" /> Mark done
          </Button>
        )}
      </div>

      {notice && <Alert tone="success">{notice}</Alert>}
      {invite.isError && <Alert tone="error">{invite.error.message}</Alert>}
      {linkError && <Alert tone="error">{linkError}</Alert>}

      {history.isLoading ? (
        <ListSkeleton />
      ) : history.isError ? (
        <Alert tone="error">{history.error.message}</Alert>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden="true" />}
          title="Nothing here yet"
          body={buyer ? "After a lister marks a service as done, it appears here and you can leave a review." : "When you finish a service, tap Mark done so the buyer can review it."}
          action={buyer ? <ButtonLink href="/search">Browse listings</ButtonLink> : undefined}
        />
      ) : (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
            {items.map((record) => (
              <li key={record.availmentId} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/listing/${record.listingId}`} className="line-clamp-1 font-medium hover:underline">
                      {record.listingTitle}
                    </Link>
                    <p className="text-xs text-muted">
                      {buyer ? record.listerName : record.buyerName} · {date(record.availedAt)}
                    </p>
                  </div>
                  {record.alreadyReviewed && <Badge tone="accent">Reviewed</Badge>}
                </div>
                {!record.alreadyReviewed && record.listingStatus === "ACTIVE" && (
                  <div>
                    {buyer ? (
                      <Button variant="secondary" className="min-h-9 px-3 text-sm" onClick={() => setReviewing(record)}>
                        <Star className="h-4 w-4" aria-hidden="true" /> Write a review
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        className="min-h-9 px-3 text-sm"
                        disabled={invite.isPending}
                        onClick={() => {
                          setNotice("");
                          invite.mutate(record);
                        }}
                      >
                        Ask for a review
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <Pager page={page} onPage={setPage} hasNext={Boolean(history.data?.hasNext)} />
        </>
      )}

      {!buyer && (
        <MarkDoneSheet
          open={marking}
          onClose={() => setMarking(false)}
          onDone={(message) => {
            setMarking(false);
            setNotice(message);
          }}
        />
      )}

      <ReviewSheet
        listingId={reviewing?.listingId ?? ""}
        listingTitle={reviewing?.listingTitle ?? ""}
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        onDone={() => {
          setReviewing(null);
          setNotice("Thanks! Your review was sent for approval.");
          void client.invalidateQueries({ queryKey: ["service-history"] });
        }}
      />
    </div>
  );
}

/**
 * Review emails link to /me/history?reviewRequest=<id>. Open the review form for that
 * listing straight away, like the old site did, then drop the id from the address.
 */
function useReviewInvitationLink(
  buyer: boolean,
  open: (listing: { listingId: string; listingTitle: string }) => void,
  notify: (message: string) => void,
  fail: (message: string) => void,
) {
  const handled = useRef(false);
  useEffect(() => {
    if (!buyer || handled.current) return;
    const url = new URL(window.location.href);
    const requestId = url.searchParams.get("reviewRequest");
    if (!requestId) return;
    handled.current = true;
    url.searchParams.delete("reviewRequest");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    void (async () => {
      try {
        const invitation = await getReviewInvitation(requestId);
        const eligibility = await getReviewEligibility(invitation.listingId);
        if (eligibility.canReview) open({ listingId: invitation.listingId, listingTitle: invitation.listingTitle });
        else notify(eligibility.message || "You have already reviewed this service.");
      } catch (error) {
        fail(error instanceof Error ? error.message : "Could not open this review invitation.");
      }
    })();
  }, [buyer, open, notify, fail]);
}
