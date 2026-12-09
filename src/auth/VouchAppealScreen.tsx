"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useVouchRecoveryStore } from "@/src/features/auth/store/vouchRecoveryStore";
import { API_URL, apiFetch } from "@/src/lib/api/client";
import { useSession } from "@/src/session/useSession";
import { Alert, Badge, Button, ButtonLink, Card, Skeleton } from "@/src/ui";

type AppealStatus = "NOT_REQUIRED" | "AWAITING_SUBMISSION" | "PENDING" | "REJECTED" | "APPROVED";

interface Appeal {
  id: string | null;
  email: string;
  status: AppealStatus | string;
  withdrawalCount: number;
  appealReason: string | null;
  moderationReason: string | null;
}

const MAX = 3000;

/**
 * Vouch appeal for listers with two or more approved vouch withdrawals. They cannot sign in until
 * an admin approves it. Three ways in, in this order: the private link from the appeal email
 * (`?token=`), the vouch recovery session after a blocked sign-in, or a signed-in session.
 */
export function VouchAppealScreen() {
  const token = useSearchParams().get("token") ?? "";
  const recovery = useVouchRecoveryStore((state) => state.session);
  const { signedIn, ready } = useSession();
  const mode = token ? "token" : recovery ? "recovery" : signedIn ? "member" : null;
  const [reason, setReason] = useState("");

  async function call(method: "GET" | "POST", body?: { reason: string }): Promise<Appeal> {
    const init: RequestInit = {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    };
    let response: Response;
    if (mode === "token") {
      response = await fetch(`${API_URL}/api/v1/public/vouch-appeal?${new URLSearchParams({ token })}`, init);
    } else if (mode === "recovery") {
      response = await fetch(`${API_URL}/api/v1/vouch-recovery/appeal`, {
        ...init,
        credentials: "omit",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${recovery?.vouchRecoveryToken}` },
      });
    } else {
      response = await apiFetch("/api/v1/vouch-appeals/me", init);
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.message || "Could not load your appeal. The link may have expired.");
    return data as Appeal;
  }

  const appeal = useQuery({
    queryKey: ["vouch-appeal", mode, token],
    queryFn: () => call("GET"),
    enabled: mode !== null,
    retry: false,
  });
  const submit = useMutation({
    mutationFn: () => call("POST", { reason: reason.trim() }),
    onSuccess: () => {
      setReason("");
      void appeal.refetch();
    },
  });

  const data = appeal.data;
  const canSubmit = data && (data.status === "AWAITING_SUBMISSION" || data.status === "REJECTED");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Vouch appeal</h1>
        <p className="text-sm leading-6 text-muted">
          Two or more people have withdrawn their vouch for you. Before you can sign in, or ask for and receive vouches
          again, an admin needs to approve an appeal from you.
        </p>
      </div>

      {!ready ? (
        <Skeleton className="h-40 w-full" />
      ) : mode === null ? (
        <Alert tone="info">
          Open the private link in your appeal email, or{" "}
          <Link href="/sign-in" className="font-medium underline underline-offset-4">
            sign in
          </Link>{" "}
          to continue to your appeal.
        </Alert>
      ) : appeal.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : appeal.isError ? (
        <Alert tone="error">{appeal.error.message}</Alert>
      ) : data ? (
        <>
          <Card className="space-y-3">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-faint">Lister account</dt>
                <dd className="font-medium">{data.email}</dd>
              </div>
              <div>
                <dt className="text-faint">Vouches withdrawn</dt>
                <dd className="font-medium">{data.withdrawalCount}</dd>
              </div>
            </dl>
            <p className="text-sm">
              Status: <Badge>{label(data.status)}</Badge>
            </p>
            {data.appealReason && (
              <div className="text-sm">
                <p className="text-faint">Your appeal</p>
                <p className="whitespace-pre-wrap">{data.appealReason}</p>
              </div>
            )}
            {data.moderationReason && (
              <div className="text-sm">
                <p className="text-faint">Admin&apos;s reason</p>
                <p className="whitespace-pre-wrap">{data.moderationReason}</p>
              </div>
            )}
          </Card>

          {data.status === "NOT_REQUIRED" && <Alert tone="success">You do not need to appeal. You can sign in as usual.</Alert>}
          {data.status === "PENDING" && <Alert tone="info">Your appeal was sent. An admin will review it and you will get an email.</Alert>}
          {data.status === "APPROVED" && <Alert tone="success">Your appeal was approved. You can sign in again.</Alert>}
          {(data.status === "NOT_REQUIRED" || data.status === "APPROVED") && (
            <ButtonLink href="/sign-in" block size="lg">
              Sign in
            </ButtonLink>
          )}

          {canSubmit && (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (reason.trim()) submit.mutate();
              }}
            >
              <label htmlFor="vouch-appeal-reason" className="flex justify-between text-sm font-medium">
                {data.status === "REJECTED" ? "Send a new appeal" : "Why should you keep listing?"}
                <span className="font-normal text-faint">
                  {reason.length}/{MAX}
                </span>
              </label>
              <textarea
                id="vouch-appeal-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value.slice(0, MAX))}
                rows={7}
                placeholder="Explain what happened, and anything the admin should know."
                className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
              />
              {submit.isError && <Alert tone="error">{submit.error.message}</Alert>}
              <Button type="submit" block size="lg" disabled={!reason.trim() || submit.isPending}>
                {submit.isPending ? "Sending" : "Send appeal"}
              </Button>
            </form>
          )}
        </>
      ) : null}
    </div>
  );
}

function label(status: string): string {
  switch (status) {
    case "AWAITING_SUBMISSION":
      return "needs your appeal";
    case "NOT_REQUIRED":
      return "not needed";
    default:
      return status.toLowerCase().replaceAll("_", " ");
  }
}
