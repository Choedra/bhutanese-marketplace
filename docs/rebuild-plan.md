# Bhutanese Marketplace: frontend rebuild plan

Status: draft for review. Frontend-only rebuild on the existing backend (`NEXT_PUBLIC_BACKEND_URL`, `/api/v1/*`).

## 1. Goals

1. **Feels like a marketplace.** Photo-first, browsable, alive, with trust visible on every card.
2. **Phone first.** Designed at 375px, then scaled up. Desktop is a centred, wider version of the same layout, not a separate product.
3. **One app, not three dashboards.** Buyers and listers share one shell. A lister simply also has "Post" and "My listings". Admin stays separate.
4. **Installable.** PWA manifest, icons, offline shell.

Non-goals for v1: in-app chat (WhatsApp is the contact channel), push notifications, payments.

## 2. What we keep, and what we replace

**Keep (data layer, no UI):** `src/lib/api/*`, every feature's `api/`, `hooks/`, `types/`, the auth store, `query-provider`, zod schemas, `LISTING_CATEGORIES`.

**Replace:** every `ui/` component, all pages and layouts, `DashboardShell`, the landing page, and the three competing colour palettes in `globals.css`.

**Clean up while moving:** route all calls through `apiFetch` (several files use raw `fetch` with the env var), and normalise `ListingReview`'s duplicate field names at the API boundary.

## 3. Backend dependencies

| # | Need | Used by | Phase |
|---|------|---------|-------|
| B1 | `sort` param on `/listings/search` (`newest`, `popular`, `price_asc`, `price_desc`) | Home "New today", search | v1.1 |
| B2 | Filters: `suburb` or `postcode`, `pricingType`, `serviceType`, price range | Search filters, "near you" | v1.1 |
| B3 | Favourites: `POST/DELETE /favourites/{listingId}`, `GET /favourites` | Save heart, Saved tab | v1.1 |
| B4 | Public seller profile: `GET /users/{id}/public` plus their listings | Seller page | v1.1 |

v1 ships without B1 to B4 by degrading gracefully: the default order stands in for "newest", state and category filters only, no heart (hidden, not disabled), and the seller block links to the listing's own lister data.

## 4. Information architecture

### Bottom tab bar (signed in or out, 5 tabs)

| Tab | Route | Notes |
|-----|-------|-------|
| Home | `/` | Feed |
| Search | `/search` | Filters, results |
| Post | `/post` | Centre button. Signed out sends the user to login, then back |
| Saved | `/saved` | Hidden until B3 lands, replaced by "Requests" for buyers |
| Me | `/me` | Profile hub |

On screens 1024px and wider the bar becomes a top header with the same five items.

### Screen list

**Public**

| Screen | Route | Content |
|--------|-------|---------|
| Home feed | `/` | Search bar, category chips (horizontal scroll), state selector, "New today" grid, "Most vouched" row, per-category rows, trust strip, footer |
| Search / browse | `/search?q&category&state` | Sticky search and filter button, results as 2-column photo grid, filter bottom sheet, infinite scroll |
| Listing detail | `/listing/[id]` | Image carousel (swipe), title, price, location, rating, seller card with vouch count and voucher avatars, description, reviews, report-scam link, **sticky bottom bar: WhatsApp / Call / Save** |
| Seller profile | `/seller/[id]` | Avatar, bio, location, vouch count, vouchers, their listings (needs B4, v1 shows what listing detail already has) |
| Terms, Privacy | `/terms`, `/privacy` | Static |

**Auth** (single-column, full-screen on phones)

Login, Sign up (role chosen up front), Verify OTP, Forgot password, Reset password, Vouch recovery, Vouch appeal.

**Signed in**

| Screen | Route | Content |
|--------|-------|---------|
| Me hub | `/me` | Avatar, name, role, links to everything below, logout |
| Profile and privacy | `/me/profile` | Photo, bio, location, email and phone visibility, verified contact change |
| My listings | `/me/listings` | Cards with status, views, edit, delete. Lister only |
| Post / edit listing | `/post`, `/me/listings/[id]/edit` | **Stepper** (Basics, Photos, Details, Price and area, Review). One question per screen on phones. Autosaved draft |
| Vouches | `/me/vouches` | Tabs: Received, Given, Requests. Offer, respond, withdraw |
| Requests and reviews | `/me/requests` | Review requests and submitted reviews |
| Service history | `/me/history` | Availed services |
| Dashboard (lister) | `/me/insights` | Views, vouches, ratings as simple stat tiles |
| Restrictions and appeals | `/me/restrictions` | Visible only if restricted |
| Feedback | `/me/feedback` | Micro and full form |
| Settings | `/me/settings` | Account |

**Admin** (`/admin/*`, desktop-leaning but phone-usable)

Dashboard, Scam reports, Vouch withdrawals, Appeals, Reviews, Feedback, Case history. Tables become **stacked cards under 768px**. No horizontal scrolling tables.

### Route consolidation

The old `buyer-dashboard`, `lister-dashboard` and `user-dashboard` trees collapse into `/me/*`. Lister-only items render only for listers. Old URLs get redirects while both UIs coexist.

## 5. Key flows (mobile)

- **Find and contact:** Home, tap a chip or search, results grid, listing, tap **WhatsApp** (prefilled message: "Hi, I saw your listing *title* on Bhutanese Marketplace"). Two taps from results.
- **Post a listing:** Post tab, stepper, Photos step uses the camera or gallery directly with client-side image compression before upload, Review step, publish, land on the live listing.
- **Trust:** every card shows a verified-vouch badge and count. The listing page shows who vouched, with avatars, because this is the app's main differentiator.

## 6. Visual direction

**Rule: this must not look like the current site.** No orange, cream, indigo, sky blue or pine green, and no Plus Jakarta Sans, Inter or Newsreader.

**Direction: clean, modern, monochrome.**

- **Canvas:** near-white `#fafafa`, white cards with a 1px hairline border (`#e4e4e7`), no drop shadows.
- **Ink and actions:** near-black `#0a0a0a`. Primary buttons are solid black. Selected chips are black.
- **One accent:** teal `#0d9488`, used only for trust (vouch counts, verified). Nothing else is coloured, so trust stands out.
- **Type:** Geist, with tight tracking on headings and medium weights. No heavy or extra-bold text.
- **Shape:** 14px card radius, 12px buttons, 8px chips and badges. No pills except avatars.
- **Layout:** image-led, dense, generous whitespace, one column on phones and a 2 to 4 column grid from tablet up.
- **Touch:** 44px minimum targets, bottom-reachable actions, safe-area padding, `100dvh`.
- **Motion:** short and purposeful (sheet slide-up), respects `prefers-reduced-motion`.
- **Imagery:** real listing photos lead. A neutral grey tile with a category icon is the fallback.
- **Accessibility:** WCAG AA contrast and visible focus.

## 7. Technical approach

- Stay on Next.js and Tailwind v4. Re-read `node_modules/next/dist/docs/` before building, because `AGENTS.md` warns this version has breaking changes.
- Server-render the public pages (home, search, listing) for speed and link previews. Add `generateMetadata` with Open Graph images so WhatsApp shares look good, which matters a lot for this community.
- React Query for data, as now. Infinite queries for feeds.
- New design-system folder `src/ui/` (Button, Chip, Card, Sheet, TabBar, Stepper, Avatar, Badge, EmptyState, Skeleton), built once and used everywhere.
- PWA: `manifest.webmanifest`, icons, theme colour, a service worker for the app shell and cached listing images.
- Build the new UI under a route group next to the old one, then swap. This avoids a big-bang cutover and avoids branch switching while the dev server is running.

## 8. Phases

| Phase | Deliverable | Rough size |
|-------|-------------|------------|
| 0 | Design tokens, `src/ui/` kit, app shell with tab bar, API client cleanup | 3 to 4 days |
| 1 | Home feed, search, listing detail, listing card, WhatsApp and share | 4 to 5 days |
| 2 | Auth screens, Me hub, profile and privacy | 3 days |
| 3 | Post and edit listing stepper, my listings | 4 days |
| 4 | Vouches, requests, reviews, history, restrictions, feedback | 4 to 5 days |
| 5 | PWA, metadata and share previews, performance and accessibility pass | 3 days |
| 6 | Admin responsive rebuild | 4 to 5 days |
| 7 | Backend additions B1 to B4 wired in (favourites, sort, filters, seller page) | 2 to 3 days after the backend ships |
| 8 | Redirects, remove the old UI, delete dead code | 1 to 2 days |

Total is roughly 4 to 5 weeks of focused work. Phases 0 to 1 give a usable public marketplace, so they are the best first checkpoint.

## 9. Open questions

1. Do you control the backend, and can B1 to B4 be built?
2. Is the monochrome direction with a teal trust accent right?
3. Should Admin be rebuilt in this effort or left as is for now?
4. Do you want the Saved tab reserved from day one, or added only when B3 lands?
5. Is WhatsApp the main contact method for every seller? Do some only have a phone number or email?
