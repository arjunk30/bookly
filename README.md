# Bookly

A full-stack appointment booking marketplace for salons, barbers, spas and clinics, built with the latest Next.js.

Customers browse local businesses, pick a service and a professional, choose a time from **live availability**, sign in and book. They can see and cancel their appointments. (Business owner dashboard and payments are on the [roadmap](docs/ROADMAP.md).)

## Tech stack

| | |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components, Cache Components, Partial Prerendering) |
| UI | React 19, Tailwind CSS v4, lucide icons |
| Client state | **Zustand** (with `persist` middleware) |
| Database | **PostgreSQL** (Neon) + **Drizzle ORM** with SQL migrations |
| Auth | **Better Auth** (self-hosted, email + password, httpOnly session cookies) |
| Mutations | **Server Actions** with Zod validation |
| Validation | Zod |
| Testing | Vitest |

## Highlights
- **Double booking is impossible, enforced by Postgres.** An exclusion constraint on `(staff_id, tstzrange(starts_at, ends_at))` rejects overlapping bookings atomically. A race test fires 10 identical bookings at once: exactly 1 succeeds. The UI recovers with a "slot just taken" flow.
- **Server-authoritative booking**: the client sends only IDs and a time. The server re-checks hours and availability and uses its own price.
- **Auth done properly**: hashed passwords, httpOnly cookies, protected routes (proxy + server checks), privilege-escalation-safe sign-up, open-redirect protection.
- **Timezone-aware slot engine**: computes bookable times per staff member from opening hours and existing bookings, in the business's local timezone. Pure and unit tested.
- **Server-first rendering**: business pages are prerendered with `generateStaticParams` and cached with `'use cache'` + tags. Only the booking wizard ships client JS.
- **URL-driven filters**: explore page filters are shareable links rendered on the server.
- **Type-safe end to end**: DB schema → inferred types → components.

## Getting started

```bash
npm install
cp .env.example .env.local     # then paste your Neon connection string + a BETTER_AUTH_SECRET
npm run db:migrate             # create tables
npm run db:seed                # demo businesses
npm run dev                    # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm test` | Unit tests |
| `npm run test:race` | Concurrency test: proves the DB blocks double bookings |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run db:generate` | Create a migration after editing `lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:studio` | Browse the database in your browser |

## Project structure

```
app/                     routes (folders = URLs)
  page.tsx               home
  businesses/            explore + filters
  b/[slug]/              business page
  b/[slug]/book/         booking wizard
  api/availability/      GET endpoint for open time slots
components/              UI (booking/ is the only client-side part)
lib/
  db/                    Drizzle schema + client
  data/                  data access layer (cached queries)
  stores/                Zustand stores
  availability.ts        slot engine (+ tests)
scripts/seed.ts          demo data
drizzle/                 generated SQL migrations
docs/                    roadmap & learning notes
```

See [docs/LEARNING.md](docs/LEARNING.md) for an explanation of every concept used.
