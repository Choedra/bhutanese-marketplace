"use client";

import { Check, Clock, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assetUrl } from "@/src/market/format";
import { Alert, Avatar, Button, Field, toast } from "@/src/ui";
import type { Member } from "./api";

/**
 * Search people by name or email and act on one (offer a vouch, or ask for one).
 * `search` and `act` are passed in so buyers and listers share the screen.
 */
export function MemberSearch({
  id,
  label,
  hint,
  actionLabel,
  doneLabel,
  doneMessage,
  search,
  act,
  invalidate,
}: {
  id: string;
  label: string;
  hint: string;
  actionLabel: string;
  doneLabel: string;
  /** The confirmation shown after acting on someone. */
  doneMessage: (member: Member) => string;
  search: (query: string, signal?: AbortSignal) => Promise<Member[]>;
  act: (member: Member) => Promise<unknown>;
  invalidate: string[][];
}) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const client = useQueryClient();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const results = useQuery({
    queryKey: [id, "search", query],
    queryFn: ({ signal }) => search(query, signal),
    enabled: query.length >= 2,
    retry: false,
  });

  const action = useMutation({
    mutationFn: act,
    onSuccess: (_data, member) => {
      setSent((current) => [...current, member.userId]);
      toast(doneMessage(member));
      invalidate.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
    },
  });

  return (
    <div className="space-y-3">
      <Field
        label={label}
        hint={hint}
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Name or email"
        autoComplete="off"
      />
      {action.isError && <Alert tone="error">{action.error.message}</Alert>}
      {results.isError && <Alert tone="error">{results.error.message}</Alert>}
      {query.length >= 2 && results.data?.length === 0 && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Search className="h-4 w-4" aria-hidden="true" /> No one found for “{query}”.
        </p>
      )}
      {results.data && results.data.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {results.data.map((member) => {
            const done = member.alreadyVouched || member.requestPending || sent.includes(member.userId);
            const doneText = member.alreadyVouched ? "Vouched" : member.requestPending ? "Pending" : doneLabel;
            return (
              <li key={member.userId} className="flex items-center gap-3 p-3">
                <Avatar name={member.name} src={assetUrl(member.profileImageUrl)} className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{member.name}</p>
                  {member.location && <p className="truncate text-xs text-muted">{member.location}</p>}
                </div>
                {done ? (
                  <span className="inline-flex items-center gap-1 text-sm text-muted">
                    {member.alreadyVouched ? <Check className="h-4 w-4" aria-hidden="true" /> : <Clock className="h-4 w-4" aria-hidden="true" />}
                    {doneText}
                  </span>
                ) : (
                  <Button variant="secondary" className="min-h-9 px-3 text-sm" disabled={action.isPending} onClick={() => action.mutate(member)}>
                    {actionLabel}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
