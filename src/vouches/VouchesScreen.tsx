"use client";

import { HandHeart, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assetUrl } from "@/src/market/format";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Avatar, Badge, Button, EmptyState, Sheet, Skeleton, toast } from "@/src/ui";
import { getGivenVouches, getReceivedVouches, getVoucherProfile, withdrawVouch, type GivenVouch, type ReceivedVouch, type VoucherProfile } from "./api";

export const date = (value: string) => new Date(value).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

export function VouchesScreen() {
  return (
    <RequireAuth>
      <Vouches />
    </RequireAuth>
  );
}

function Vouches() {
  const { user } = useSession();
  if (!user) return null;
  const lister = user.accessType === "LISTER";
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Vouches</h1>
        <p className="mt-1 text-sm text-muted">
          {lister ? "People who stand behind you. More vouches mean more trust." : "Listers you have vouched for."}
        </p>
      </div>
      {lister ? <Received /> : <Given />}
    </div>
  );
}

function Received() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReceivedVouch | null>(null);
  const query = useQuery({ queryKey: ["received-vouches", page], queryFn: () => getReceivedVouches(page) });

  if (query.isLoading) return <ListSkeleton />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const items = query.data?.items ?? [];

  if (items.length === 0 && page === 1) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
        title="No vouches yet"
        body="Ask people who know you to vouch for you. You can send requests from the Requests tab."
      />
    );
  }

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
        {items.map((vouch) => (
          <li key={vouch.vouchId} className="flex items-center gap-3 p-4">
            <Avatar name={vouch.member.name} src={assetUrl(vouch.member.profileImageUrl)} className="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{vouch.member.name}</p>
              <p className="truncate text-xs text-muted">
                {vouch.member.location ? `${vouch.member.location} · ` : ""}
                {date(vouch.vouchedAt)}
              </p>
            </div>
            <Button variant="secondary" className="min-h-9 px-3 text-sm" onClick={() => setSelected(vouch)}>
              Profile
            </Button>
          </li>
        ))}
      </ul>
      <Pager page={page} onPage={setPage} hasNext={Boolean(query.data?.hasNext)} />
      <Sheet open={Boolean(selected)} onClose={() => setSelected(null)} title="Member profile">
        {selected && <VoucherDetails vouch={selected} />}
      </Sheet>
    </>
  );
}

function VoucherDetails({ vouch }: { vouch: ReceivedVouch }) {
  const profile = useQuery({
    queryKey: ["voucher-profile", vouch.member.userId],
    queryFn: () => getVoucherProfile(vouch.member.userId),
    // Contact visibility can change at any time, so always ask again.
    staleTime: 0,
    gcTime: 0,
  });
  return <VoucherProfileView vouch={vouch} p={profile.data} loading={profile.isLoading} error={profile.error} />;
}

function VoucherProfileView({ vouch, p, loading, error }: { vouch: ReceivedVouch; p?: VoucherProfile; loading: boolean; error: Error | null }) {
  const name = p?.name ?? vouch.member.name;
  const location = p ? p.location : vouch.member.location;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3.5">
        <Avatar name={name} src={assetUrl(p?.profileImageUrl ?? vouch.member.profileImageUrl)} className="h-14 w-14 text-base" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{name}</p>
          {location && (
            <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{location}</span>
            </p>
          )}
          <p className="mt-0.5 text-xs text-muted">Vouched for you on {date(vouch.vouchedAt)}</p>
        </div>
      </div>
      {loading ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : p ? (
        <>
          {p.bio && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted">{p.bio}</p>}
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            <Contact icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={p.email} href={p.email ? `mailto:${p.email}` : null} />
            <Contact icon={<Phone className="h-4 w-4" aria-hidden="true" />} label="Phone" value={p.phoneNumber} href={p.phoneNumber ? `tel:${p.phoneNumber}` : null} />
          </ul>
          <p className="text-xs leading-5 text-muted">Members choose in their settings whether to share their email and phone. Private details are not shown.</p>
        </>
      ) : error ? (
        <Alert tone="error">{error.message}</Alert>
      ) : null}
    </div>
  );
}

function Contact({ icon, label, value, href }: { icon: ReactNode; label: string; value: string | null; href: string | null }) {
  const body = (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-wash text-ink">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className={value ? "block break-all text-sm font-medium" : "block text-sm text-muted"}>{value ?? "Private"}</span>
      </span>
    </>
  );
  return (
    <li>
      {href ? (
        <a href={href} className="flex items-center gap-3 p-3 transition-colors hover:bg-wash">
          {body}
        </a>
      ) : (
        <div className="flex items-center gap-3 p-3">{body}</div>
      )}
    </li>
  );
}

function Given() {
  const query = useQuery({ queryKey: ["given-vouches"], queryFn: getGivenVouches });
  const client = useQueryClient();
  const [target, setTarget] = useState<GivenVouch | null>(null);
  const [reason, setReason] = useState("");
  const withdraw = useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => withdrawVouch(id, why),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["given-vouches"] });
      setTarget(null);
      toast("Vouch withdrawn.");
    },
  });

  if (query.isLoading) return <ListSkeleton />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const vouches = query.data?.vouches ?? [];

  const close = () => {
    if (withdraw.isPending) return;
    setTarget(null);
    setReason("");
    withdraw.reset();
  };

  return (
    <>
      {vouches.length === 0 ? (
        <EmptyState
          icon={<HandHeart className="h-6 w-6" aria-hidden="true" />}
          title="You have not vouched for anyone"
          body="When a lister you know asks, or from the Requests tab, you can give your vouch."
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {vouches.map((vouch) => (
            <li key={vouch.vouchId} className="flex items-center gap-3 p-4">
              <Avatar name={vouch.listerName} className="h-11 w-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{vouch.listerName}</p>
                <p className="text-xs text-muted">Vouched {date(vouch.vouchedAt)}</p>
              </div>
              {vouch.vouchStatus !== "ACTIVE" ? (
                <Badge>Withdrawn</Badge>
              ) : vouch.withdrawalPending ? (
                <Badge>Withdrawal pending</Badge>
              ) : (
                <Button variant="secondary" className="min-h-9 px-3 text-sm" onClick={() => setTarget(vouch)}>
                  Withdraw
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <Sheet open={Boolean(target)} onClose={close} title="Withdraw your vouch?">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (target && reason.trim()) withdraw.mutate({ id: target.vouchId, why: reason.trim() });
          }}
        >
          <p className="text-sm text-muted">
            Tell an administrator why you want to withdraw your vouch for{" "}
            <span className="font-medium text-ink">{target?.listerName}</span>. They will review it.
          </p>
          <label className="block text-sm font-medium" htmlFor="withdraw-reason">
            Reason
          </label>
          <textarea
            id="withdraw-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={4}
            maxLength={500}
            className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
          />
          {withdraw.isError && <Alert tone="error">{withdraw.error.message}</Alert>}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" block onClick={close} disabled={withdraw.isPending}>
              Keep vouch
            </Button>
            <Button type="submit" variant="danger" block disabled={!reason.trim() || withdraw.isPending}>
              {withdraw.isPending ? "Sending" : "Send request"}
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}

export function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}

export function Pager({ page, onPage, hasNext }: { page: number; onPage: (page: number) => void; hasNext: boolean }) {
  if (page === 1 && !hasNext) return null;
  return (
    <div className="flex items-center justify-between">
      <Button variant="secondary" disabled={page === 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-muted">Page {page}</span>
      <Button variant="secondary" disabled={!hasNext} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  );
}
