"use client";

import { Inbox } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Badge, Button, Chip, ChipRow, EmptyState, Sheet, Skeleton, toast } from "@/src/ui";
import { Pager } from "@/src/vouches/VouchesScreen";
import type { Decision, Paged } from "./api";

export const when = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={status === "APPROVED" || status === "RESOLVED" ? "accent" : status === "REJECTED" ? "danger" : "neutral"}>{status.replaceAll("_", " ").toLowerCase()}</Badge>;
}

/** A labelled line of detail inside a case card. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="text-sm">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="whitespace-pre-wrap break-words">{children}</dd>
    </div>
  );
}

export function CaseCard({ title, status, children, action }: { title: string; status: string; children: ReactNode; action?: ReactNode }) {
  return (
    <li className="space-y-3 rounded-[var(--radius-card)] border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 break-words font-semibold">{title}</h2>
        <StatusBadge status={status} />
      </div>
      <dl className="space-y-2">{children}</dl>
      {action}
    </li>
  );
}

interface QueueProps<T> {
  queryKey: string;
  filters?: Array<{ value: string; label: string }>;
  load: (filter: string, page: number) => Promise<Paged<T>>;
  id: (item: T) => string;
  /** Whether this case still needs a decision. */
  open: (item: T) => boolean;
  render: (item: T) => { title: string; status: string; details: ReactNode };
  decide: (item: T, action: Decision, reason: string) => Promise<unknown>;
  empty: string;
  approveLabel?: string;
  rejectLabel?: string;
  /** Sheet heading and the summary shown above the reason box. */
  sheetTitle: string;
}

/** A filterable, paged list of cases, each with a "Decide" button that opens a reason-required sheet. */
export function Queue<T>({ queryKey, filters, load, id, open, render, decide, empty, approveLabel = "Approve", rejectLabel = "Reject", sheetTitle }: QueueProps<T>) {
  const [filter, setFilter] = useState(filters?.[0]?.value ?? "");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<T | null>(null);
  const [reason, setReason] = useState("");
  const client = useQueryClient();

  const query = useQuery({ queryKey: ["admin", queryKey, filter, page], queryFn: () => load(filter, page) });
  const save = useMutation({
    mutationFn: ({ item, action }: { item: T; action: Decision }) => decide(item, action, reason.trim()),
    onSuccess: (_data, { action }) => {
      toast(action === "APPROVE" ? "Approved." : "Rejected.");
      void client.invalidateQueries({ queryKey: ["admin"] });
      void client.invalidateQueries({ queryKey: ["admin-overview"] });
      setTarget(null);
      setReason("");
    },
  });

  const close = () => {
    if (save.isPending) return;
    setTarget(null);
    setReason("");
    save.reset();
  };

  const items = query.data?.items ?? [];

  return (
    <div className="space-y-4">
      {filters && (
        <ChipRow label="Filter by status">
          {filters.map((item) => (
            <Chip
              key={item.value}
              selected={filter === item.value}
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
            >
              {item.label}
            </Chip>
          ))}
        </ChipRow>
      )}

      {query.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.isError ? (
        <Alert tone="error">{query.error.message}</Alert>
      ) : items.length === 0 ? (
        <EmptyState icon={<Inbox className="h-6 w-6" aria-hidden="true" />} title="Nothing here" body={empty} />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {query.data?.total} {query.data?.total === 1 ? "case" : "cases"}
          </p>
          <ul className="space-y-3">
            {items.map((item) => {
              const view = render(item);
              return (
                <CaseCard
                  key={id(item)}
                  title={view.title}
                  status={view.status}
                  action={
                    open(item) ? (
                      <Button variant="secondary" block onClick={() => setTarget(item)}>
                        Decide
                      </Button>
                    ) : undefined
                  }
                >
                  {view.details}
                </CaseCard>
              );
            })}
          </ul>
          <Pager page={page} onPage={setPage} hasNext={Boolean(query.data?.hasNext)} />
        </>
      )}

      <Sheet open={Boolean(target)} onClose={close} title={sheetTitle}>
        <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
          {target && <p className="text-sm font-medium">{render(target).title}</p>}
          <div>
            <label htmlFor="decision-reason" className="mb-1.5 flex justify-between text-sm font-medium">
              Your reason <span className="font-normal text-faint">{reason.length}/1000</span>
            </label>
            <textarea
              id="decision-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value.slice(0, 1000))}
              rows={4}
              placeholder="Explain your decision. The people involved may see it."
              className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
            />
          </div>
          {save.isError && <Alert tone="error">{save.error.message}</Alert>}
          <div className="flex gap-2">
            <Button type="button" variant="danger" block disabled={!reason.trim() || save.isPending} onClick={() => target && save.mutate({ item: target, action: "REJECT" })}>
              {rejectLabel}
            </Button>
            <Button type="button" block disabled={!reason.trim() || save.isPending} onClick={() => target && save.mutate({ item: target, action: "APPROVE" })}>
              {approveLabel}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
