"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getRecoveryRequestCount,
  getRecoveryVouchCount,
  inviteRecoveryBuyer,
  requestRecoveryVouch,
  searchRecoveryBuyers,
} from "@/src/features/auth/api/vouchRecovery";
import { useVouchRecoveryStore } from "@/src/features/auth/store/vouchRecoveryStore";
import { assetUrl } from "@/src/market/format";
import { Alert, Avatar, Button, Card, Field, TrustBadge } from "@/src/ui";

/**
 * Shown when a lister signs in but has lost vouches. They get a short-lived recovery
 * session (kept in memory only) to ask buyers for vouches until the minimum is met.
 */
export function VouchRecoveryScreen() {
  const router = useRouter();
  const { session, expiresAt, pendingBuyerIds, markPending, clear, complete } = useVouchRecoveryStore();
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const query = search.trim();

  // The recovery token expires; drop the session when it does.
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      clear();
      setError("Your recovery session has expired. Sign in again to continue.");
    }, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session, expiresAt, clear]);

  const count = useQuery({
    queryKey: ["vouch-recovery-count", session?.vouchRecoveryToken],
    queryFn: ({ signal }) => getRecoveryVouchCount(signal),
    enabled: Boolean(session),
    refetchInterval: session ? 5000 : false,
    retry: false,
  });
  const pending = useQuery({
    queryKey: ["vouch-recovery-request-count", session?.vouchRecoveryToken],
    queryFn: ({ signal }) => getRecoveryRequestCount(signal),
    enabled: Boolean(session),
    refetchInterval: session ? 5000 : false,
    retry: false,
  });
  const buyers = useQuery({
    queryKey: ["vouch-recovery-buyers", session?.vouchRecoveryToken, query],
    queryFn: ({ signal }) => searchRecoveryBuyers(query, 1, signal),
    enabled: Boolean(session && query.length >= 2),
    retry: false,
  });

  // Enough vouches: send them back to sign in with a success notice.
  useEffect(() => {
    if (!session || !count.data?.requirementMet || count.data.userId !== session.user.id) return;
    complete();
    router.replace("/sign-in");
  }, [session, count.data, complete, router]);

  const request = useMutation({
    mutationFn: requestRecoveryVouch,
    onSuccess: (response, buyerId) => {
      if (response.status === "PENDING") markPending(buyerId);
      setNotice(response.message || "Request sent.");
      void pending.refetch();
      void count.refetch();
    },
    onError: (err: Error) => setError(err.message),
  });
  const invite = useMutation({
    mutationFn: inviteRecoveryBuyer,
    onSuccess: () => {
      setEmail("");
      setNotice("Invitation sent.");
      void pending.refetch();
    },
    onError: (err: Error) => setError(err.message),
  });

  if (!session) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Recovery session ended</h1>
        {error ? <Alert tone="error">{error}</Alert> : <Alert>Sign in to start getting your vouches back.</Alert>}
        <Link href="/sign-in" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Back to sign in
        </Link>
      </div>
    );
  }

  const results = buyers.data?.buyers ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Get your vouches back</h1>
        <p className="text-muted">{session.message}</p>
      </div>

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Your vouches</p>
          <TrustBadge count={count.data?.activeVouches ?? session.activeVouchCount} />
        </div>
        <p className="text-2xl font-semibold">
          {count.data?.activeVouches ?? session.activeVouchCount}
          <span className="text-base font-normal text-muted">
            {" "}
            of {count.data?.requiredVouches ?? session.requiredVouchCount} needed
          </span>
        </p>
        {pending.data && <p className="text-sm text-muted">Pending requests: {pending.data.pendingRequestCount}</p>}
      </Card>

      {count.data?.appealRequired && (
        <Alert tone="error">
          Your sign-in is restricted until an admin approves a vouch appeal.{" "}
          <Link href="/vouch-appeal" className="font-medium underline underline-offset-4">
            Send your appeal
          </Link>
        </Alert>
      )}
      {count.error && <Alert tone="error">{count.error.message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {count.data && !count.data.appealRequired && (
        <>
          <div className="space-y-3">
            <Field
              label="Find a buyer"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setError("");
                setNotice("");
              }}
              placeholder="Name, email or phone"
            />
            {query.length >= 2 && !buyers.isLoading && results.length === 0 && (
              <p className="text-sm text-muted">No buyers found. Invite them by email below.</p>
            )}
            {buyers.error && <Alert tone="error">{buyers.error.message}</Alert>}
            {results.length > 0 && (
              <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
                {results.map((buyer) => {
                  const name = `${buyer.firstName} ${buyer.lastName}`;
                  const requested = buyer.requestPending || pendingBuyerIds.includes(buyer.userId);
                  return (
                    <li key={buyer.userId} className="flex items-center gap-3 p-3">
                      <Avatar name={name} src={assetUrl(buyer.profileImageUrl)} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
                      {buyer.alreadyVouched ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-trust-ink">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> Vouched
                        </span>
                      ) : buyer.withdrawnBefore ? (
                        <span className="text-xs text-muted">Unavailable</span>
                      ) : requested ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Requested
                        </span>
                      ) : (
                        <Button variant="secondary" onClick={() => request.mutate(buyer.userId)} disabled={request.isPending}>
                          Ask to vouch
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="space-y-3 border-t border-line pt-5">
            <Field
              label="Invite someone by email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="friend@example.com"
            />
            <Button variant="secondary" block onClick={() => invite.mutate(email)} disabled={!email.trim() || invite.isPending}>
              {invite.isPending ? "Sending" : "Send invitation"}
            </Button>
          </div>
        </>
      )}

      <p className="text-center text-sm text-muted">
        This page updates by itself when vouches arrive.{" "}
        <Link href="/sign-in" onClick={() => clear()} className="font-semibold text-ink underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
