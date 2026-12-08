"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useMyRestrictions } from "@/src/features/lister-restrictions/hooks/useMyRestrictions";
import { useSubmitAppeal } from "@/src/features/lister-restrictions/hooks/useSubmitAppeal";
import { RequireAuth } from "@/src/session/RequireAuth";
import { Alert, Badge, Button, Skeleton } from "@/src/ui";

export function AccountScreen() {
  return (
    <RequireAuth>
      <Account />
    </RequireAuth>
  );
}

function Account() {
  const restrictions = useMyRestrictions();
  const appeal = useSubmitAppeal();
  const [reason, setReason] = useState("");

  if (restrictions.isPending) return <Skeleton className="mx-auto h-64 max-w-xl" />;
  if (restrictions.isError) return <Alert tone="error">{restrictions.error.message}</Alert>;

  const r = restrictions.data;
  const status = r.latestAppealStatus ? r.latestAppealStatus.replaceAll("_", " ").toLowerCase() : null;

  if (!r.restricted) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Account status</h1>
        <div className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-white p-5">
          <ShieldCheck className="h-6 w-6 shrink-0 text-trust-ink" aria-hidden="true" />
          <p className="text-sm">Your account is in good standing. There are no restrictions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Account status</h1>

      <div className="space-y-3 rounded-[var(--radius-card)] border border-line bg-white p-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          <h2 className="font-semibold">Your account is restricted</h2>
        </div>
        {r.message && <p className="text-sm text-muted">{r.message}</p>}
        <dl className="space-y-2 text-sm">
          {r.reason && (
            <div>
              <dt className="text-faint">Reason</dt>
              <dd>{r.reason}</dd>
            </div>
          )}
          {r.sourceListingTitle && (
            <div>
              <dt className="text-faint">Reported listing</dt>
              <dd>{r.sourceListingTitle}</dd>
            </div>
          )}
          {r.reference && (
            <div>
              <dt className="text-faint">Reference</dt>
              <dd>{r.reference}</dd>
            </div>
          )}
          {r.restrictedAt && (
            <div>
              <dt className="text-faint">Since</dt>
              <dd>{new Date(r.restrictedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}</dd>
            </div>
          )}
        </dl>
        {status && (
          <p className="text-sm">
            Latest appeal: <Badge>{status}</Badge>
          </p>
        )}
      </div>

      {r.appealAllowed ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim()) appeal.mutate({ reason: reason.trim() }, { onSuccess: () => setReason("") });
          }}
        >
          <h2 className="text-lg font-semibold tracking-tight">Appeal this restriction</h2>
          <label htmlFor="appeal-reason" className="flex justify-between text-sm font-medium">
            Why should it be lifted? <span className="font-normal text-faint">{reason.length}/2000</span>
          </label>
          <textarea
            id="appeal-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value.slice(0, 2000))}
            rows={6}
            className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
          />
          {appeal.isError && <Alert tone="error">{appeal.error.message}</Alert>}
          {appeal.isSuccess && <Alert tone="success">{appeal.data.message || "Appeal sent. An administrator will review it."}</Alert>}
          <Button type="submit" block size="lg" disabled={!reason.trim() || appeal.isPending}>
            {appeal.isPending ? "Sending" : "Send appeal"}
          </Button>
        </form>
      ) : (
        <Alert tone="info">
          {status ? "Your appeal is with an administrator. We will update this page." : "An appeal is not available for this restriction."}
        </Alert>
      )}
    </div>
  );
}
