"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { reportScam } from "@/src/features/listing/api/reportScam";
import { Alert, Button, Sheet } from "@/src/ui";

const REASONS = [
  { value: "SCAM", label: "Scam or fraud" },
  { value: "FAKE_LISTING", label: "Fake or misleading listing" },
  { value: "FRAUDULENT_PAYMENT", label: "Suspicious payment request" },
  { value: "IMPERSONATION", label: "Impersonation" },
  { value: "OTHER", label: "Other suspicious activity" },
];

/** Report the seller behind a listing. An admin reviews every report; the seller is not told who sent it. */
export function ReportSheet({
  listingId,
  sellerName,
  open,
  onClose,
  onDone,
}: {
  listingId: string;
  sellerName: string;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: () => reportScam(listingId, { reason, details: details.trim() }),
    onSuccess: () => {
      setReason("");
      setDetails("");
      onDone();
    },
  });

  return (
    <Sheet open={open} onClose={() => !send.isPending && onClose()} title="Report this listing">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (reason) send.mutate();
        }}
      >
        <p className="text-sm leading-6 text-muted">
          Tell us what seems wrong with {sellerName}&apos;s listing. An admin reviews every report, and {sellerName} is not
          told who sent it. If you are in danger, call 000.
        </p>
        <div>
          <label htmlFor="report-reason" className="mb-1.5 block text-sm font-medium">
            Reason
          </label>
          <select
            id="report-reason"
            value={reason}
            required
            onChange={(event) => setReason(event.target.value)}
            className="h-12 w-full rounded-xl border border-line-strong bg-white px-3 text-base outline-none focus:border-ink sm:text-sm"
          >
            <option value="" disabled>
              Choose a reason
            </option>
            {REASONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="report-details" className="mb-1.5 flex justify-between text-sm font-medium">
            What happened? <span className="font-normal text-faint">{details.length}/1000</span>
          </label>
          <textarea
            id="report-details"
            value={details}
            onChange={(event) => setDetails(event.target.value.slice(0, 1000))}
            rows={4}
            placeholder="For example, they asked for payment before meeting, or the photos belong to someone else."
            className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
          />
        </div>
        {send.isError && <Alert tone="error">{send.error.message}</Alert>}
        <Button type="submit" variant="danger" block size="lg" disabled={!reason || send.isPending}>
          {send.isPending ? "Sending" : "Send report"}
        </Button>
      </form>
    </Sheet>
  );
}
