"use client";

import { History, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Badge, Button, ButtonLink, EmptyState, Sheet } from "@/src/ui";
import { ListSkeleton, Pager, date } from "@/src/vouches/VouchesScreen";
import { MarkDoneSheet } from "./MarkDoneSheet";
import { getHistory, sendReviewRequest, submitReview, type Availment } from "./api";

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
  const [reviewing, setReviewing] = useState<Availment | null>(null);
  const [notice, setNotice] = useState("");
  const [marking, setMarking] = useState(false);
  const buyer = user?.accessType === "BUYER";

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
            {buyer ? "Services sellers have marked as done for you." : "Services you have marked as done for buyers."}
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

      {history.isLoading ? (
        <ListSkeleton />
      ) : history.isError ? (
        <Alert tone="error">{history.error.message}</Alert>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden="true" />}
          title="Nothing here yet"
          body={buyer ? "After a seller marks a service as done, it appears here and you can leave a review." : "When you finish a service, tap Mark done so the buyer can review it."}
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
        record={reviewing}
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

function ReviewSheet({ record, onClose, onDone }: { record: Availment | null; onClose: () => void; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const send = useMutation({
    mutationFn: () => submitReview(record?.listingId ?? "", { rating, comment: comment.trim(), tags: [] }),
    onSuccess: () => {
      setRating(0);
      setComment("");
      onDone();
    },
  });
  const valid = rating >= 1 && comment.trim().length >= 10;

  return (
    <Sheet open={Boolean(record)} onClose={() => !send.isPending && onClose()} title="Write a review">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) send.mutate();
        }}
      >
        <p className="text-sm text-muted">
          How was <span className="font-medium text-ink">{record?.listingTitle}</span>?
        </p>
        <div role="radiogroup" aria-label="Rating" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              onClick={() => setRating(value)}
              className="grid h-11 w-11 place-items-center rounded-lg hover:bg-wash"
            >
              <Star className={value <= rating ? "h-7 w-7 fill-ink text-ink" : "h-7 w-7 text-line-strong"} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="review-comment" className="mb-1.5 flex justify-between text-sm font-medium">
            Your experience <span className="font-normal text-faint">{comment.length}/1000</span>
          </label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value.slice(0, 1000))}
            rows={5}
            placeholder="What was it like?"
            className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
          />
          {comment.length > 0 && comment.trim().length < 10 && <p className="mt-1 text-xs text-danger">Write at least 10 characters.</p>}
        </div>
        {send.isError && <Alert tone="error">{send.error.message}</Alert>}
        <Button type="submit" block size="lg" disabled={!valid || send.isPending}>
          {send.isPending ? "Sending" : "Send review"}
        </Button>
      </form>
    </Sheet>
  );
}
