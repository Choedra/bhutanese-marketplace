"use client";

import { Inbox } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { VoucherTermsNotice } from "@/src/legal/VoucherTermsNotice";
import { assetUrl } from "@/src/market/format";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Avatar, Badge, Button, EmptyState, toast } from "@/src/ui";
import {
  getIncomingRequests,
  getSentRequests,
  offerVouch,
  requestVouch,
  respondToRequest,
  searchMembers,
  searchListers,
} from "./api";
import { MemberSearch } from "./MemberSearch";
import { ListSkeleton, Pager, date } from "./VouchesScreen";

export function RequestsScreen() {
  return (
    <RequireAuth>
      <Requests />
    </RequireAuth>
  );
}

function Requests() {
  const { user } = useSession();
  if (!user) return null;
  const lister = user.accessType === "LISTER";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Requests</h1>
        <p className="mt-1 text-sm text-muted">
          {lister ? "Ask people you know to vouch for you." : "Answer vouch requests, or vouch for a lister you trust."}
        </p>
      </div>
      {lister ? <ListerRequests /> : <BuyerRequests />}
    </div>
  );
}

function BuyerRequests() {
  return (
    <>
      <Incoming />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Vouch for a lister</h2>
        <MemberSearch
          id="offer"
          label="Find a lister"
          hint="Only vouch for people you know and trust."
          actionLabel="Vouch"
          doneLabel="Vouched"
          doneMessage={(member) => `You now vouch for ${member.name}.`}
          search={searchListers}
          act={(member) => offerVouch(member.userId)}
          invalidate={[["given-vouches"]]}
        />
        <VoucherTermsNotice action="giving a vouch" />
      </section>
    </>
  );
}

function Incoming() {
  const { user } = useSession();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["incoming-vouch-requests"], queryFn: getIncomingRequests });
  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => respondToRequest(user?.id ?? "", id, accept),
    onSuccess: (_data, { accept }) => {
      toast(accept ? "Vouch sent. Thank you for vouching." : "Request declined.");
      void client.invalidateQueries({ queryKey: ["incoming-vouch-requests"] });
      void client.invalidateQueries({ queryKey: ["given-vouches"] });
    },
  });

  if (query.isLoading) return <ListSkeleton />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const pending = (query.data ?? []).filter((request) => request.status === "PENDING");

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">Asking for your vouch</h2>
      {respond.isError && <Alert tone="error">{respond.error.message}</Alert>}
      {pending.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title="No requests right now"
          body="When a lister asks for your vouch, it will show up here."
        />
      ) : (
        <ul className="space-y-3">
          {pending.map((request) => {
            const name = `${request.requesterFirstName} ${request.requesterLastName}`.trim();
            const busy = respond.isPending && respond.variables?.id === request.requestId;
            return (
              <li key={request.requestId} className="space-y-3 rounded-[var(--radius-card)] border border-line bg-white p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={name} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{name}</p>
                    <p className="text-xs text-muted">{date(request.requestedAt)}</p>
                  </div>
                </div>
                {request.message && <p className="rounded-xl bg-wash px-3 py-2 text-sm">{request.message}</p>}
                <div className="flex gap-2">
                  <Button variant="secondary" block disabled={busy} onClick={() => respond.mutate({ id: request.requestId, accept: false })}>
                    Decline
                  </Button>
                  <Button block disabled={busy} onClick={() => respond.mutate({ id: request.requestId, accept: true })}>
                    {busy ? "Sending" : "Vouch"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pending.length > 0 && <VoucherTermsNotice />}
    </section>
  );
}

function ListerRequests() {
  const [page, setPage] = useState(1);
  const sent = useQuery({ queryKey: ["sent-vouch-requests", page], queryFn: () => getSentRequests(page) });
  const items = sent.data?.items ?? [];

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Ask for a vouch</h2>
        <MemberSearch
          id="ask"
          label="Find someone you know"
          hint="They get your request and can accept or decline."
          actionLabel="Ask"
          doneLabel="Requested"
          doneMessage={(member) => `Vouch request sent to ${member.name}.`}
          search={searchMembers}
          act={(member) => requestVouch(member.userId, "Hi! Would you vouch for me on Bhutanese Marketplace?")}
          invalidate={[["sent-vouch-requests"]]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Your requests</h2>
        {sent.isLoading ? (
          <ListSkeleton />
        ) : sent.isError ? (
          <Alert tone="error">{sent.error.message}</Alert>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted">You have not asked anyone yet.</p>
        ) : (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
              {items.map((request) => (
                <li key={request.requestId} className="flex items-center gap-3 p-4">
                  <Avatar name={request.memberName} src={assetUrl(request.profileImageUrl)} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{request.memberName}</p>
                    <p className="text-xs text-muted">{date(request.requestedAt)}</p>
                  </div>
                  <Badge tone={request.status === "ACCEPTED" ? "accent" : request.status === "DECLINED" ? "danger" : "neutral"}>
                    {request.status.charAt(0) + request.status.slice(1).toLowerCase()}
                  </Badge>
                </li>
              ))}
            </ul>
            <Pager page={page} onPage={setPage} hasNext={Boolean(sent.data?.hasNext)} />
          </>
        )}
      </section>
    </>
  );
}
