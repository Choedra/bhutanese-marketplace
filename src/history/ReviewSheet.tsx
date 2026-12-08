"use client";

import { useMutation } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useState } from "react";
import { Alert, Button, Sheet } from "@/src/ui";
import { submitReview } from "./api";

/** Star rating and a short comment. Reviews are checked by an admin before they appear. */
export function ReviewSheet({
  listingId,
  listingTitle,
  open,
  onClose,
  onDone,
}: {
  listingId: string;
  listingTitle: string;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const send = useMutation({
    mutationFn: () => submitReview(listingId, { rating, comment: comment.trim(), tags: [] }),
    onSuccess: () => {
      setRating(0);
      setComment("");
      onDone();
    },
  });
  const valid = rating >= 1 && comment.trim().length >= 10;

  return (
    <Sheet open={open} onClose={() => !send.isPending && onClose()} title="Write a review">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) send.mutate();
        }}
      >
        <p className="text-sm text-muted">
          How was <span className="font-medium text-ink">{listingTitle}</span>?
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
