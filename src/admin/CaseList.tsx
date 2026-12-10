"use client";

import { ChevronDown, Download, ImageOff, Inbox, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assetUrl } from "@/src/market/format";
import { Alert, Button, Chip, ChipRow, EmptyState, Field, Sheet, Skeleton } from "@/src/ui";
import { Pager } from "@/src/vouches/VouchesScreen";
import {
  decideCase,
  exportCases,
  getCaseHistory,
  getCases,
  getFeedbackImage,
  getListerWithdrawalHistory,
  type WithdrawalFilter,
  getReporterSummary,
  getServiceDetails,
  type CaseKind,
  type CaseRow,
} from "./api";
import { Detail, StatusBadge, when } from "./Queue";

interface KindConfig {
  statuses: string[];
  /** The status a moderator usually wants to see first. */
  start: string;
  maxReason: number;
  approve?: string;
  reject?: string;
  title: (row: CaseRow) => string;
}

const KINDS: Record<CaseKind, KindConfig> = {
  withdrawals: {
    statuses: ["PENDING", "APPROVED", "REJECTED"],
    start: "PENDING",
    maxReason: 500,
    approve: "Allow withdrawal",
    reject: "Keep vouch",
    title: (r) => `${r.person ?? "A buyer"} wants to withdraw their vouch for ${r.lister ?? "a lister"}`,
  },
  "scam-reports": {
    statuses: ["PENDING", "APPROVED", "REJECTED"],
    start: "PENDING",
    maxReason: 1000,
    approve: "Uphold report",
    reject: "Dismiss",
    title: (r) => `Report on ${r.lister ?? "a lister"}${r.listingTitle ? `: ${r.listingTitle}` : ""}`,
  },
  "scam-appeals": {
    statuses: ["PENDING", "APPROVED", "REJECTED"],
    start: "PENDING",
    maxReason: 1000,
    approve: "Lift restriction",
    reject: "Keep restriction",
    title: (r) => `Restriction appeal from ${r.person ?? r.lister ?? "a lister"}`,
  },
  "vouch-appeals": {
    statuses: ["AWAITING_SUBMISSION", "PENDING", "APPROVED", "REJECTED"],
    start: "PENDING",
    maxReason: 1000,
    approve: "Approve appeal",
    reject: "Reject appeal",
    title: (r) => `Vouch appeal from ${r.person ?? "a member"}`,
  },
  feedback: {
    statuses: ["NEW", "IN_PROGRESS", "RESOLVED"],
    start: "NEW",
    maxReason: 2000,
    title: (r) => `Feedback from ${r.person ?? "someone anonymous"}`,
  },
};

const label = (status: string) => {
  const text = status.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Cases of one kind: cards on phones and a table from `md` up, with status chips, date filters, export, and a review sheet. */
export function CaseList({ kind }: { kind: CaseKind }) {
  const config = KINDS[kind];
  const [status, setStatus] = useState(config.start);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const filters = { status, from, to, page };
  const cases = useQuery({
    queryKey: ["admin", "cases", kind, status, from, to, page],
    queryFn: ({ signal }) => getCases(kind, filters, signal),
  });

  const rows = cases.data?.rows ?? [];
  const selected = rows.find((row) => row.id === openId) ?? null;
  const totals = cases.data?.totals ?? {};
  const allCount = Object.values(totals).reduce((sum, n) => sum + n, 0);
  const dated = Boolean(from || to);

  const pick = (next: string) => {
    setStatus(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <ChipRow label="Filter by status">
            {config.statuses.map((value) => (
              <Chip key={value} selected={status === value} onClick={() => pick(value)}>
                {label(value)}
                {typeof totals[value] === "number" ? ` ${totals[value]}` : ""}
              </Chip>
            ))}
            <Chip selected={status === "ALL"} onClick={() => pick("ALL")}>
              All{cases.data ? ` ${allCount}` : ""}
            </Chip>
          </ChipRow>
        </div>
        <Button variant="secondary" className="min-h-10 shrink-0 px-3" onClick={() => setFiltersOpen(true)} aria-label="Dates and export">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {dated && <span className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />}
        </Button>
      </div>

      {dated && (
        <p className="text-sm text-muted">
          Submitted {from ? `from ${when(from)}` : ""} {to ? `to ${when(to)}` : ""}.{" "}
          <button
            type="button"
            className="font-medium text-ink underline underline-offset-4"
            onClick={() => {
              setFrom("");
              setTo("");
              setPage(1);
            }}
          >
            Clear dates
          </button>
        </p>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}

      {cases.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : cases.isError ? (
        <Alert tone="error">{cases.error.message}</Alert>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Inbox className="h-6 w-6" aria-hidden="true" />} title="Nothing here" body="No cases match these filters." />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => {
                    setNotice("");
                    setOpenId(row.id);
                  }}
                  className="block w-full space-y-2 rounded-[var(--radius-card)] border border-line bg-white p-4 text-left transition-colors hover:border-line-strong"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-words font-semibold">{config.title(row)}</span>
                    <StatusBadge status={row.status} />
                  </span>
                  {row.reason && <span className="line-clamp-2 block text-sm text-muted">{row.reason}</span>}
                  <span className="block text-xs text-faint">
                    {when(row.submittedAt)}
                    {row.moderator ? ` · decided by ${row.moderator}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-line bg-white md:block">
            <table className="w-full text-sm">
              <thead className="bg-wash/60">
                <tr className="text-left text-xs text-faint">
                  <th className="px-4 py-2.5 font-medium">Case</th>
                  <th className="px-4 py-2.5 font-medium">Submitted</th>
                  <th className="px-4 py-2.5 font-medium">Decided by</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer hover:bg-wash/60"
                    onClick={() => {
                      setNotice("");
                      setOpenId(row.id);
                    }}
                  >
                    <td className="max-w-md px-4 py-3">
                      {/* The button makes each row reachable by keyboard; the row click is a bigger target. */}
                      <button type="button" className="block text-left font-medium hover:underline">
                        {config.title(row)}
                      </button>
                      {row.reason && <span className="mt-0.5 line-clamp-1 block text-muted">{row.reason}</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{when(row.submittedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{row.moderator ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-center text-xs text-faint">
            {cases.data?.total} {cases.data?.total === 1 ? "case" : "cases"} · page {page} of {Math.max(1, cases.data?.totalPages ?? 1)}
          </p>
          <Pager page={page} onPage={setPage} hasNext={page < (cases.data?.totalPages ?? 1)} />
        </>
      )}

      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        kind={kind}
        filters={filters}
        onDates={(nextFrom, nextTo) => {
          setFrom(nextFrom);
          setTo(nextTo);
          setPage(1);
        }}
      />

      <Sheet open={Boolean(selected)} onClose={() => setOpenId(null)} title={selected ? config.title(selected) : "Case"}>
        {selected && (
          <CaseDetail
            key={selected.id}
            row={selected}
            config={config}
            onSaved={() => {
              setOpenId(null);
              setNotice("Saved. The case stays available under All.");
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function FiltersSheet({
  open,
  onClose,
  kind,
  filters,
  onDates,
}: {
  open: boolean;
  onClose: () => void;
  kind: CaseKind;
  filters: { status: string; from: string; to: string; page: number };
  onDates: (from: string, to: string) => void;
}) {
  const download = useMutation({
    mutationFn: (format: "csv" | "xlsx") => exportCases(kind, filters, format),
    onSuccess: ({ blob, name }) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });

  return (
    <Sheet open={open} onClose={onClose} title="Dates and export">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => onDates(event.target.value, filters.to)} />
          <Field label="To" type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => onDates(filters.from, event.target.value)} />
        </div>
        <p className="text-xs text-muted">Dates filter when the case was submitted, in UTC.</p>

        <div className="space-y-2 border-t border-line pt-4">
          <p className="text-sm font-medium">Export these cases</p>
          <p className="text-xs text-muted">Includes every matching case across all pages, up to 10,000.</p>
          {download.isError && <Alert tone="error">{download.error.message}</Alert>}
          <div className="flex gap-2">
            <Button variant="secondary" block disabled={download.isPending} onClick={() => download.mutate("csv")}>
              <Download className="h-4 w-4" aria-hidden="true" /> CSV
            </Button>
            <Button variant="secondary" block disabled={download.isPending} onClick={() => download.mutate("xlsx")}>
              <Download className="h-4 w-4" aria-hidden="true" /> {download.isPending ? "Preparing" : "Excel + photos"}
            </Button>
          </div>
        </div>

        <Button block onClick={onClose}>
          Done
        </Button>
      </div>
    </Sheet>
  );
}

function CaseDetail({ row, config, onSaved }: { row: CaseRow; config: KindConfig; onSaved: () => void }) {
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const [nextStatus, setNextStatus] = useState(row.status === "NEW" ? "IN_PROGRESS" : "RESOLVED");
  const isFeedback = row.kind === "feedback";
  const pending = isFeedback || row.status === "PENDING";

  const save = useMutation({
    mutationFn: (choice: string) => decideCase(row, choice, reason.trim()),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin"] });
      void client.invalidateQueries({ queryKey: ["admin-overview"] });
      onSaved();
    },
  });

  return (
    <div className="space-y-5">
      <dl className="space-y-3">
        <StatusLine row={row} />
        {row.person && (
          <Detail label="Submitted by">
            {row.person}
            {row.email ? `, ${row.email}` : ""}
          </Detail>
        )}
        {row.lister && <Detail label="Lister">{row.lister}</Detail>}
        <Detail label={isFeedback ? "Message" : "Their reason"}>{row.reason || "Nothing submitted yet."}</Detail>
        {row.details && <Detail label="Details">{row.details}</Detail>}
        {row.decisionReason && (
          <Detail label={`Decision${row.moderatedAt ? `, ${when(row.moderatedAt)}` : ""}${row.moderator ? ` by ${row.moderator}` : ""}`}>
            {row.decisionReason}
          </Detail>
        )}
        {row.sourceReportId && <Detail label="From report">{row.sourceReportId}</Detail>}
        <Detail label="Reference">
          <span className="break-all font-mono text-xs">{row.id}</span>
        </Detail>
      </dl>

      <div className="space-y-2">
        {isFeedback && row.photoUrl && (
          <Reveal label="Screenshot">
            <Screenshot id={row.id} />
          </Reveal>
        )}
        {row.listingId && (
          <Reveal label={`Service: ${row.listingTitle ?? "details"}`}>
            <ServiceDetails id={row.listingId} />
          </Reveal>
        )}
        {row.kind === "scam-reports" && row.personId && (
          <Reveal label="Reporter's record">
            <ReporterRecord id={row.personId} />
          </Reveal>
        )}
        {(row.kind === "withdrawals" || row.kind === "vouch-appeals") && row.listerId && (
          <Reveal label="Lister's withdrawal record">
            <ListerRecord id={row.listerId} currentRequestId={row.kind === "withdrawals" ? row.id : null} />
          </Reveal>
        )}
        {(row.kind === "feedback" || row.kind === "vouch-appeals") && (
          <Reveal label="History">
            <History kind={row.kind} id={row.id} />
          </Reveal>
        )}
      </div>

      {pending && (
        <form
          className="space-y-3 border-t border-line pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim() && isFeedback) save.mutate(nextStatus);
          }}
        >
          <h3 className="font-semibold">{isFeedback ? "Update status" : "Your decision"}</h3>
          {isFeedback && (
            <div role="radiogroup" aria-label="New status" className="flex gap-2">
              {config.statuses
                .filter((value) => value !== row.status)
                .map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={nextStatus === value}
                    onClick={() => setNextStatus(value)}
                    className={`min-h-11 flex-1 rounded-xl border px-2 text-sm font-medium ${nextStatus === value ? "border-ink bg-ink text-white" : "border-line-strong bg-white"}`}
                  >
                    {label(value)}
                  </button>
                ))}
            </div>
          )}
          <div>
            <label htmlFor="case-reason" className="mb-1.5 flex justify-between text-sm font-medium">
              Reason <span className="font-normal text-faint">{reason.length}/{config.maxReason}</span>
            </label>
            <textarea
              id="case-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value.slice(0, config.maxReason))}
              rows={4}
              placeholder="Explain your decision. It is included in notifications when we can reach the people involved."
              className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-ink sm:text-sm"
            />
          </div>
          {save.isError && <Alert tone="error">{save.error.message}</Alert>}
          {isFeedback ? (
            <Button type="submit" block size="lg" disabled={!reason.trim() || save.isPending}>
              {save.isPending ? "Saving" : "Save status"}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button type="button" variant="danger" block disabled={!reason.trim() || save.isPending} onClick={() => save.mutate("REJECT")}>
                {config.reject}
              </Button>
              <Button type="button" block disabled={!reason.trim() || save.isPending} onClick={() => save.mutate("APPROVE")}>
                {config.approve}
              </Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

function StatusLine({ row }: { row: CaseRow }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <StatusBadge status={row.status} />
      <span className="text-muted">submitted {when(row.submittedAt)}</span>
    </div>
  );
}

/** A button that shows extra detail below it, loading only when opened. */
function Reveal({ label: text, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm font-medium"
      >
        <span className="min-w-0 truncate">{text}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && <div className="border-t border-line p-3">{children}</div>}
    </div>
  );
}

function Counts({ items }: { items: Array<[string, number]> }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      {items.map(([name, value]) => (
        <div key={name} className="flex flex-col-reverse rounded-lg bg-wash p-2">
          <dt className="text-xs text-muted">{name}</dt>
          <dd className="text-lg font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReporterRecord({ id }: { id: string }) {
  const query = useQuery({ queryKey: ["admin", "reporter", id], queryFn: () => getReporterSummary(id) });
  if (query.isLoading) return <Skeleton className="h-16 w-full" />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const d = query.data;
  if (!d) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">Every report {d.reporterName} has made, including this one.</p>
      <Counts
        items={[
          ["Total", d.totalReports],
          ["Upheld", d.approvedReports],
          ["Dismissed", d.rejectedReports],
        ]}
      />
    </div>
  );
}

const withdrawalFilters: Array<[WithdrawalFilter, string]> = [
  ["ALL", "All"],
  ["PENDING", "Pending"],
  ["APPROVED", "Allowed"],
  ["REJECTED", "Refused"],
];

/** Every withdrawal request about this lister, so an admin can spot a pattern before deciding. */
function ListerRecord({ id, currentRequestId }: { id: string; currentRequestId: string | null }) {
  const [status, setStatus] = useState<WithdrawalFilter>("ALL");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["admin", "lister-withdrawals", id, status, page],
    queryFn: () => getListerWithdrawalHistory(id, page, status),
    placeholderData: (previous) => previous,
  });
  if (query.isLoading) return <Skeleton className="h-16 w-full" />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const d = query.data;
  if (!d) return null;
  const requests = d.history.requests;
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        Vouch withdrawal requests about {d.listerName}, from {d.uniqueRequesters} {d.uniqueRequesters === 1 ? "person" : "people"}
        {d.firstRequestedAt ? `. First on ${when(d.firstRequestedAt)}` : ""}
        {d.lastRequestedAt && d.lastRequestedAt !== d.firstRequestedAt ? `, latest on ${when(d.lastRequestedAt)}` : ""}.
      </p>
      <Counts
        items={[
          ["Total", d.totalRequests],
          ["Allowed", d.approvedRequests],
          ["Refused", d.rejectedRequests],
        ]}
      />
      {d.totalRequests > 0 && (
        <>
          <ChipRow label="Filter withdrawal history">
            {withdrawalFilters.map(([value, name]) => (
              <Chip
                key={value}
                selected={status === value}
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                {name}
              </Chip>
            ))}
          </ChipRow>
          {requests.length === 0 ? (
            <p className="text-sm text-muted">No requests with this status.</p>
          ) : (
            <ul className={`divide-y divide-line rounded-lg border border-line ${query.isFetching ? "opacity-60" : ""}`}>
              {requests.map((request) => (
                <li key={request.withdrawalRequestId} className="space-y-2 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {request.buyerName}
                        {request.withdrawalRequestId === currentRequestId && (
                          <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-white">This request</span>
                        )}
                      </p>
                      <p className="break-all text-xs text-muted">
                        {[request.buyerEmail ?? "Email private", request.buyerPhoneNumber ?? "Phone private"].join(" · ")}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                  <p className="text-xs text-faint">
                    Asked {when(request.requestedAt)} · vouched {when(request.vouchedAt)}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm">{request.reason}</p>
                  {request.moderatedAt && (
                    <p className="border-l-2 border-line-strong pl-3 text-sm text-muted">
                      <span className="block text-xs text-faint">Decided {when(request.moderatedAt)}</span>
                      {request.adminReason || "No reason recorded."}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pager page={page} onPage={setPage} hasNext={d.history.hasNext} />
        </>
      )}
    </div>
  );
}

function History({ kind, id }: { kind: "feedback" | "vouch-appeals"; id: string }) {
  const query = useQuery({ queryKey: ["admin", "history", kind, id], queryFn: () => getCaseHistory(kind, id) });
  if (query.isLoading) return <Skeleton className="h-16 w-full" />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  if (!query.data?.length) return <p className="text-sm text-muted">No changes yet.</p>;
  return (
    <ol className="space-y-3">
      {query.data.map((change, index) => (
        <li key={index} className="border-l-2 border-line-strong pl-3 text-sm">
          <p className="font-medium">
            {change.previousStatus ? `${label(change.previousStatus)} to ` : ""}
            {label(change.status)}
          </p>
          <p className="text-xs text-faint">
            {when(change.changedAt)}, {change.admin}
          </p>
          {change.appealReason && <p className="mt-1 whitespace-pre-wrap">Appeal: {change.appealReason}</p>}
          <p className="mt-1 whitespace-pre-wrap text-muted">{change.reason}</p>
        </li>
      ))}
    </ol>
  );
}

function ServiceDetails({ id }: { id: string }) {
  const query = useQuery({ queryKey: ["admin", "service", id], queryFn: () => getServiceDetails(id) });
  if (query.isLoading) return <Skeleton className="h-24 w-full" />;
  if (query.isError) return <Alert tone="error">{query.error.message}</Alert>;
  const data = query.data ?? {};
  const images = Array.isArray(data.images) ? (data.images as string[]) : [];
  return (
    <div className="space-y-3">
      <dl className="space-y-2">
        {Object.entries(data)
          .filter(([key]) => key !== "images")
          .map(([key, value]) => (
            <Detail key={key} label={key.replace(/([A-Z])/g, " $1").toLowerCase()}>
              {Array.isArray(value) ? value.join(", ") : String(value ?? "None")}
            </Detail>
          ))}
      </dl>
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={assetUrl(src)} alt="Service photo" loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-wash object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Screenshots need the admin's sign-in, so they are fetched with it and shown from memory. */
function Screenshot({ id }: { id: string }) {
  const image = useQuery({
    queryKey: ["admin", "feedback-image", id],
    queryFn: async () => URL.createObjectURL(await getFeedbackImage(id)),
    staleTime: Infinity,
  });
  if (image.isLoading) return <Skeleton className="h-40 w-full" />;
  if (image.isError || !image.data) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <ImageOff className="h-4 w-4" aria-hidden="true" /> Screenshot unavailable
      </p>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.data} alt="Screenshot sent with this feedback" className="max-h-80 w-full rounded-lg object-contain" />;
}
