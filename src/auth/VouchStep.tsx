"use client";

import { Check, Clock, Mail, Search } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useInviteUser } from "@/src/features/auth/hooks/useInviteUser";
import { useMemberSearch } from "@/src/features/auth/hooks/useMemberSearch";
import { useRequestVouch } from "@/src/features/auth/hooks/useRequestVouch";
import { useVouchCount } from "@/src/features/auth/hooks/useVouchCount";
import type { VouchUserSearchResponse } from "@/src/features/auth/types/vouches";
import { assetUrl } from "@/src/market/format";
import { Alert, Avatar, Button, Field, TrustBadge } from "@/src/ui";

/** Someone this lister has asked: a member (vouch request) or an email (invitation). */
type Sent =
  | { kind: "member"; id: string; name: string; photo: string | null }
  | { kind: "invite"; email: string };

/*
 * The backend has no list of sent requests for someone who has not finished signing up,
 * so the list is kept on this device, per account, and survives a refresh or a later visit.
 */
const sentKey = (userId: string) => `bhutanese-marketplace-vouch-sent-v1:${userId}`;

const SENT_EVENT = "bhutanese-marketplace-vouch-sent";

function parseSent(raw: string | null): Sent[] {
  try {
    const saved = JSON.parse(raw ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function readSentRaw(userId: string): string | null {
  try {
    return localStorage.getItem(sentKey(userId));
  } catch {
    return null;
  }
}

function subscribeSent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SENT_EVENT, onChange);
  };
}

function sameSent(a: Sent, b: Sent) {
  return a.kind === "member" ? b.kind === "member" && a.id === b.id : b.kind === "invite" && a.email === b.email;
}

/**
 * Lister step: ask existing members to vouch. The backend decides when the
 * requirement is met, so "Continue" only unlocks from its count.
 */
export function VouchStep({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [search, setSearch] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  // Read after hydration (the server has no saved list), and again whenever it changes.
  const sentRaw = useSyncExternalStore(subscribeSent, () => readSentRaw(userId), () => null);
  const sent = useMemo(() => parseSent(sentRaw), [sentRaw]);

  const count = useVouchCount(userId);
  const members = useMemberSearch(userId, search);
  const requestVouch = useRequestVouch();
  const invite = useInviteUser();

  const results = Array.from(new Map(members.results.map((m) => [m.userId, m])).values());

  const asked = new Set(sent.flatMap((item) => (item.kind === "member" ? [item.id] : [])));

  function remember(item: Sent) {
    const next = [item, ...parseSent(readSentRaw(userId)).filter((other) => !sameSent(other, item))];
    try {
      localStorage.setItem(sentKey(userId), JSON.stringify(next));
    } catch {
      // Private mode or full storage: the list cannot be kept on this device.
    }
    window.dispatchEvent(new Event(SENT_EVENT));
  }

  function ask(member: VouchUserSearchResponse) {
    if (member.withdrawnBefore || asked.has(member.userId) || requestVouch.isPending) return;
    const item: Sent = {
      kind: "member",
      id: member.userId,
      name: `${member.firstName} ${member.lastName}`.trim(),
      photo: member.profileImageUrl ?? null,
    };
    setAsking(member.userId);
    requestVouch.mutate(
      {
        requesterUserId: userId,
        payload: { targetUserId: member.userId, message: "I'd like you to vouch for me as a community member." },
      },
      {
        onSettled: () => setAsking(null),
        onSuccess: () => {
          remember(item);
          setSearch("");
          count.refetch();
        },
        // Asked before, for example on another visit: it is still waiting, so list it.
        onError: (error) => {
          if (!/already exists/i.test(error.message)) return;
          remember(item);
          setSearch("");
          requestVouch.reset();
        },
      },
    );
  }

  function sendInvite() {
    const email = inviteEmail.trim();
    if (!email) return;
    invite.mutate(
      { userId, data: { email, message: "I'd like you to vouch for me on Bhutanese Marketplace." } },
      {
        onSuccess: () => {
          remember({ kind: "invite", email });
          setInviteEmail("");
        },
        onError: (error) => {
          if (!/already been sent/i.test(error.message)) return;
          remember({ kind: "invite", email });
          setInviteEmail("");
          invite.reset();
        },
      },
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

      {sent.length > 0 && (
        <section aria-labelledby="sent-heading" className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 id="sent-heading" className="text-sm font-medium">
              Requests sent
            </h2>
            <span className="text-xs text-muted">{sent.length}</span>
          </div>
          <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
            {sent.map((item) =>
              item.kind === "member" ? (
                <li key={`m-${item.id}`} className="flex items-center gap-3 p-3">
                  <Avatar name={item.name} src={assetUrl(item.photo)} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Waiting for reply
                  </span>
                </li>
              ) : (
                <li key={`i-${item.email}`} className="flex items-center gap-3 p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-line/60 text-muted">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.email}</span>
                  <span className="shrink-0 text-xs text-muted">Invitation sent</span>
                </li>
              ),
            )}
          </ul>
          <p className="text-xs text-muted">
            When someone accepts, your vouch count above goes up. Saved on this device.
          </p>
        </section>
      )}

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
              return (
                <li key={member.userId} className="flex items-center gap-3 p-3">
                  <Avatar name={name} src={assetUrl(member.profileImageUrl)} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
                  {member.withdrawnBefore ? (
                    <span className="text-xs text-muted">Unavailable</span>
                  ) : asked.has(member.userId) ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Requested
                    </span>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => ask(member)}
                      loading={asking === member.userId}
                      disabled={requestVouch.isPending}
                    >
                      {asking === member.userId ? "Asking" : "Ask to vouch"}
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
        <Button variant="secondary" block onClick={sendInvite} disabled={!inviteEmail.trim()} loading={invite.isPending}>
          {invite.isPending ? "Sending invitation" : "Send invitation"}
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
