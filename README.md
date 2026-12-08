# Bhutanese Marketplace

A mobile-first web app for the Bhutanese community in Australia to find and offer trusted services.
This is a ground-up frontend rebuild. It uses the existing backend API unchanged.

## Run it

```bash
pnpm install
cp .env.example .env.local   # then check the values
pnpm dev --port 3001
```

In dev, `BACKEND_ORIGIN` proxies `/api/*` to the backend, so the backend's CORS allow-list does not matter.
For a production build, set `NEXT_PUBLIC_BACKEND_URL` to the real API address and leave `BACKEND_ORIGIN` unset.

## Layout

| Path | What |
|------|------|
| `src/ui` | Design-system components (Button, Chip, Sheet, Field, AppShell, ...) |
| `src/market` | Home, search and listing screens |
| `src/auth`, `src/me`, `src/session` | Sign in, sign up, recovery, profile, session helpers |
| `src/features/*` | Data layer only: API calls, React Query hooks, types (no UI) |
| `docs/rebuild-plan.md` | Screen list, design direction and phases |

## Design

Monochrome and clean: near-white canvas, black actions, Geist type, one teal accent reserved for trust (vouches).
