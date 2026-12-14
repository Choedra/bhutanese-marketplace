"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { getPublicLister } from "./api";
import { useSession } from "@/src/session/useSession";
import { ShareProfileButton } from "./ShareProfileButton";
import { Alert, Avatar, Button, ButtonLink, Card, EmptyState, Skeleton, TrustBadge } from "@/src/ui";
import { ListingCard, ListingGrid } from "@/src/market/ListingCard";
import { assetUrl } from "@/src/market/format";
import { LISTING_STATES } from "@/src/features/listing/constants/categories";
export function PublicListerScreen({ id }: { id: string }) {
  const { user, ready } = useSession();
  const [page, setPage] = useState(1);
  const profile = useQuery({
    queryKey: ["public-lister", id, user?.id ?? "anonymous", page],
    queryFn: ({ signal }) => getPublicLister(id, page, signal, !!user),
    enabled: ready,
    staleTime: 0,
  });
  if (profile.isPending)
    return (
      <div className="space-y-5">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  if (profile.isError)
    return (
      <Alert tone="error">
        {profile.error.message}{" "}
        <Link href="/search" className="underline">
          Browse services
        </Link>
      </Alert>
    );
  const p = profile.data;
  const state = LISTING_STATES.find((s) => s.code === p.state)?.name;
  return (
    <div className="space-y-8">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar
              name={p.name}
              src={assetUrl(p.profileImageUrl)}
              className="h-20 w-20 text-xl"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Lister profile
              </p>
              <h1 className="break-words text-2xl font-semibold tracking-tight">
                {p.name}
              </h1>
              {(p.location || state) && (
                <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {[p.location, state].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>
          <ShareProfileButton id={p.id} name={p.name} />
        </div>
        {p.bio && (
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted">
            {p.bio}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
          <TrustBadge count={p.activeVouches} />
          <span>
            Member since{" "}
            {new Date(p.memberSince).toLocaleDateString("en-AU", {
              month: "short",
              year: "numeric",
            })}{" "}
            · {p.listings.totalElements}{" "}
            {p.listings.totalElements === 1 ? "live listing" : "live listings"}
          </span>
        </div>
        {!user && (
          <Link
            href={`/sign-in?next=${encodeURIComponent(`/listers/${id}`)}`}
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Sign in to contact this lister
          </Link>
        )}
        {(p.email || p.phoneNumber) && (
          <div className="flex gap-3 border-t border-line pt-4">
            {p.phoneNumber && (
              <ButtonLink
                variant="whatsapp"
                href={`https://wa.me/${p.phoneNumber.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${p.name}, I found your profile on Bhutanese Marketplace. I'd like to ask about your services.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 px-3 sm:flex-none sm:px-5"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden">WhatsApp</span>
                <span className="hidden sm:inline">Message on WhatsApp</span>
              </ButtonLink>
            )}
            {p.email && (
              <ButtonLink variant="secondary" href={`mailto:${p.email}`} className="min-w-0 flex-1 px-3 sm:flex-none sm:px-5">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Email lister
              </ButtonLink>
            )}
          </div>
        )}
      </Card>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Services by {p.name}</h2>
        {p.listings.listings.length ? (
          <ListingGrid>
            {p.listings.listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </ListingGrid>
        ) : (
          <EmptyState
            title="No live listings yet"
            body="This lister’s services will appear here when published."
          />
        )}
        {p.listings.totalPages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted">
              Page {page} of {p.listings.totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={!p.listings.hasNext}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
