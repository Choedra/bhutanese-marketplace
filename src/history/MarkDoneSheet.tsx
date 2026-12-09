"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMyListings } from "@/src/features/listing/hooks/useMyListings";
import { Alert, Avatar, Button, Field, Sheet, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/ui";
import { markDone, searchBuyers, type Buyer } from "./api";

/**
 * A lister marks a service as done for a buyer, which emails the buyer a review invitation.
 * Pass `listingId` to fix the listing (on the listing page); without it the lister picks one.
 */
export function MarkDoneSheet({
  open,
  onClose,
  onDone,
  listingId: fixedListingId,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  listingId?: string;
}) {
  const listings = useMyListings();
  const active = (listings.data?.listings ?? []).filter((listing) => listing.status === "ACTIVE");
  const [chosen, setChosen] = useState("");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const client = useQueryClient();
  const listingId = fixedListingId ?? (chosen || active[0]?.id || "");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const buyers = useQuery({
    queryKey: ["mark-done-buyers", listingId, query],
    queryFn: ({ signal }) => searchBuyers(listingId, query, signal),
    enabled: open && Boolean(listingId) && query.length >= 2,
    retry: false,
  });

  const mark = useMutation({
    mutationFn: (buyer: Buyer) => markDone(listingId, buyer.userId),
    onSuccess: (message) => {
      void client.invalidateQueries({ queryKey: ["service-history"] });
      setText("");
      setQuery("");
      onDone(message);
    },
  });

  return (
    <Sheet open={open} onClose={() => !mark.isPending && onClose()} title="Mark a service as done">
      <div className="space-y-4">
        {fixedListingId ? null : listings.isLoading ? (
          <p className="text-sm text-muted">Loading your listings</p>
        ) : active.length === 0 ? (
          <Alert tone="info">You need an active listing to mark a service as done.</Alert>
        ) : (
          <div>
            <label htmlFor="done-listing" className="mb-1.5 block text-sm font-medium">
              Which listing?
            </label>
            <Select value={listingId || undefined} onValueChange={setChosen}>
              <SelectTrigger id="done-listing">
                <SelectValue placeholder="Choose a listing" />
              </SelectTrigger>
              <SelectContent>
                {active.map((listing) => (
                  <SelectItem key={listing.id} value={listing.id}>
                    {listing.listingTitle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {listingId && (
          <>
            <Field
              label="Who was it for?"
              hint="Search the buyer by name or email. They get a review invitation."
              type="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
              autoComplete="off"
            />
            {mark.isError && <Alert tone="error">{mark.error.message}</Alert>}
            {buyers.isError && <Alert tone="error">{buyers.error.message}</Alert>}
            {query.length >= 2 && buyers.data?.length === 0 && <p className="text-sm text-muted">No buyers found for “{query}”.</p>}
            {buyers.data && buyers.data.length > 0 && (
              <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line">
                {buyers.data.map((buyer) => {
                  const name = `${buyer.firstName} ${buyer.lastName}`.trim();
                  return (
                    <li key={buyer.userId} className="flex items-center gap-3 p-3">
                      <Avatar name={name} className="h-10 w-10" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{name}</p>
                        {buyer.email && <p className="truncate text-xs text-muted">{buyer.email}</p>}
                        {buyer.alreadyReviewed ? (
                          <p className="text-xs text-muted">Already reviewed</p>
                        ) : buyer.whatsappContacted ? (
                          <p className="text-xs text-trust-ink">Contacted you on WhatsApp</p>
                        ) : null}
                      </div>
                      <Button variant="secondary" className="min-h-9 px-3 text-sm" disabled={mark.isPending} onClick={() => mark.mutate(buyer)}>
                        Mark done
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
