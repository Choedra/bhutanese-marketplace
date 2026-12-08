"use client";

import { Check, Clock, Search } from "lucide-react";
import { useState } from "react";
import { useInviteUser } from "@/src/features/auth/hooks/useInviteUser";
import { useMemberSearch } from "@/src/features/auth/hooks/useMemberSearch";
import { useRequestVouch } from "@/src/features/auth/hooks/useRequestVouch";
import { useVouchCount } from "@/src/features/auth/hooks/useVouchCount";
import type { VouchUserSearchResponse } from "@/src/features/auth/types/vouches";
import { assetUrl } from "@/src/market/format";
import { Alert, Avatar, Button, Field, TrustBadge } from "@/src/ui";

/**
 * Lister step: ask existing members to vouch. The backend decides when the
 * requirement is met, so "Continue" only unlocks from its count.
 */
export function VouchStep({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [search, setSearch] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [pending, setPending] = useState<string[]>([]);

  const count = useVouchCount(userId);
  const members = useMemberSearch(userId, search);
  const requestVouch = useRequestVouch();
  const invite = useInviteUser();

  const results = Array.from(new Map(members.results.map((m) => [m.userId, m])).values());

  function ask(member: VouchUserSearchResponse) {
    if (member.withdrawnBefore || pending.includes(member.userId) || requestVouch.isPending) return;
    requestVouch.mutate(
      {
        requesterUserId: userId,
        payload: { targetUserId: member.userId, message: "I'd like you to vouch for me as a community member." },
      },
      {
        onSuccess: () => {
          setPending((list) => [...list, member.userId]);
          setSearch("");
          count.refetch();
        },
      },
    );
  }

  function sendInvite() {
    const email = inviteEmail.trim();
    if (!email) return;
    invite.mutate(
      { userId, data: { email, message: "I'd like you to vouch for me on Bhutanese Marketplace." } },
      { onSuccess: () => setInviteEmail("") },
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Get vouched</h1>
        <p className="text-muted">
          Listers need vouches from people the community already trusts. Ask members you know.
        </p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-line bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Your vouches</p>
          <TrustBadge count={count.activeVouches} />
        </div>
        <p className="mt-2 text-2xl font-semibold">
          {count.activeVouches}
          <span className="text-base font-normal text-muted"> of {count.requiredVouches || "?"} needed</span>
        </p>
        {count.requirementMet ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-trust-ink">
            <Check className="h-4 w-4" aria-hidden="true" /> Requirement met
          </p>
        ) : (
          !count.isLoading && (
            <p className="mt-1 text-sm text-muted">
              {count.remainingVouches} more {count.remainingVouches === 1 ? "vouch" : "vouches"} needed.
            </p>
          )
        )}
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-[2.35rem] h-4 w-4 text-faint" aria-hidden="true" />
          <Field
            label="Find a member"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name"
            className="pl-10"
            type="search"
          />
        </div>
        {search.trim().length >= 2 && !members.isLoading && results.length === 0 && (
          <p className="text-sm text-muted">No members found. Invite them by email below.</p>
        )}
        {results.length > 0 && (
          <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
            {results.map((member) => {
              const name = `${member.firstName} ${member.lastName}`;
              const asked = pending.includes(member.userId);
              return (
                <li key={member.userId} className="flex items-center gap-3 p-3">
                  <Avatar name={name} src={assetUrl(member.profileImageUrl)} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
                  {member.withdrawnBefore ? (
                    <span className="text-xs text-muted">Unavailable</span>
                  ) : asked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Requested
                    </span>
                  ) : (
                    <Button variant="secondary" onClick={() => ask(member)} disabled={requestVouch.isPending}>
                      Ask to vouch
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {requestVouch.error && <Alert tone="error">{requestVouch.error.message}</Alert>}
        {members.error && <Alert tone="error">{members.error.message}</Alert>}
      </div>

      <div className="space-y-3 border-t border-line pt-5">
        <Field
          label="Not on Bhutanese Marketplace yet?"
          type="email"
          value={inviteEmail}
          onChange={(event) => setInviteEmail(event.target.value)}
          placeholder="friend@example.com"
          hint="We will email them an invitation to vouch for you."
        />
        <Button variant="secondary" block onClick={sendInvite} disabled={!inviteEmail.trim() || invite.isPending}>
          {invite.isPending ? "Sending" : "Send invitation"}
        </Button>
        {invite.isSuccess && <Alert tone="success">Invitation sent.</Alert>}
        {invite.isError && <Alert tone="error">{invite.error.message}</Alert>}
      </div>

      <Button size="lg" block onClick={onDone} disabled={!count.requirementMet}>
        {count.requirementMet ? "Continue" : "Waiting for vouches"}
      </Button>
      {!count.requirementMet && (
        <p className="text-center text-xs text-muted">
          This page updates by itself when vouches arrive. You can come back later and sign in to check.
        </p>
      )}
    </div>
  );
}
