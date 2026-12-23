# Learning notes: how Bookly works

Read this alongside the code. Each section points at the file where the idea is used.

---

## Phase 1

### 1. The App Router: folders are URLs
Every folder in `app/` is a URL segment; a `page.tsx` inside makes it visitable.

| File | URL |
|---|---|
| `app/page.tsx` | `/` |
| `app/businesses/page.tsx` | `/businesses` |
| `app/b/[slug]/page.tsx` | `/b/glow-studio`, `/b/fade-factory`, … |
| `app/b/[slug]/book/page.tsx` | `/b/glow-studio/book` |
| `app/api/availability/route.ts` | `/api/availability` (JSON, not a page) |

`[slug]` in brackets is a **dynamic segment**: one file handles every business.
`layout.tsx` wraps pages and stays mounted while you navigate (our header and footer).
`not-found.tsx` renders whenever code calls `notFound()`.

### 2. Server Components vs Client Components
By default every component is a **Server Component**: it runs only on the server, can be `async`, and can query the database directly. Its JavaScript is never sent to the browser.

```tsx
// app/page.tsx: no useEffect, no API call, just await the data
export default async function HomePage() {
  const businesses = await listBusinesses();
  ...
}
```

Add `"use client"` at the top of a file when you need **interactivity**: `useState`, `onClick`, browser APIs. In Bookly only the booking wizard is a Client Component (`components/booking/`). Everything else ships zero JS.

**Rule of thumb:** fetch on the server, pass small props down, keep the client part as small as possible. See how `app/b/[slug]/book/page.tsx` builds a trimmed `forClient` object before handing it to `<BookingWizard>`. Every prop you pass to a client component is sent to the browser.

### 3. Caching with Cache Components (`'use cache'`)
`cacheComponents: true` is on in `next.config.ts`. That means:

- Mark a function with `'use cache'` and its result is stored and reused across requests (`lib/data/businesses.ts`).
- `cacheLife('hours')` says how long to keep it.
- `cacheTag('businesses')` labels it so we can invalidate it later with `updateTag('businesses')` when an owner edits their business (Phase 3).
- Things that depend on the **request** (`searchParams`, `cookies()`, the current time) must be inside `<Suspense>`. Next.js prerenders everything outside it as static HTML and streams the rest.

Look at the build output (`npm run build`):

```
○ /                      static, rebuilt at most hourly
◐ /businesses            static shell + streamed results (reads searchParams)
○ /b/glow-studio         prerendered via generateStaticParams
ƒ /api/availability      runs on every request
```

> Gotcha: because the page shell streams first, `notFound()` inside `<Suspense>` shows the
> 404 UI and adds `<meta name="robots" content="noindex">`, but the HTTP status is 200.

### 4. URL as state
The explore filters live in the URL (`/businesses?category=salon&city=Mumbai`) instead of `useState`. Benefits: shareable links, the back button works, and the server renders the filtered list. The home page search is a plain `<form action="/businesses">`, so it works even before JS loads.

### 5. Zustand for client state
`lib/stores/booking-store.ts` holds *what the user picked* (service, staff, date, slot). Any wizard component reads just the piece it needs:

```ts
const serviceId = useBookingStore((s) => s.serviceId);   // re-renders only when serviceId changes
```

When picking several fields at once, wrap the selector in `useShallow` so the component doesn't re-render on unrelated changes.

`persist` + `sessionStorage` keeps the selection across a refresh. `skipHydration: true` + `rehydrate()` in an effect avoids a **hydration mismatch**: the server has no sessionStorage, so the first browser render must match the server's empty state.

**What doesn't go in Zustand:** server data. Businesses and slots come from the server; the store only holds selections.

### 6. Route Handlers for reads, Server Actions for writes
`app/api/availability/route.ts` is a `GET` endpoint the wizard calls whenever you change date/staff. Reads are GETs (parallel and safe to retry). In Phase 2, *creating* a booking will be a **Server Action**: a function marked `'use server'` that a form calls directly.

Input is validated with **Zod** before touching the database. Never trust query params.

### 7. Drizzle ORM
- `lib/db/schema.ts` defines tables in TypeScript. Types like `Business` are inferred from it.
- `npm run db:generate` turns schema changes into SQL files in `drizzle/` (commit these).
- `npm run db:migrate` applies them to the database.
- `npm run db:studio` opens a browser UI to look at your data.
- `import "server-only"` in `lib/db/index.ts` makes the build fail if client code ever imports the DB.

### 8. Time zones: the classic booking bug
A salon in Mumbai opens at 10:00 **IST**, but servers usually run in **UTC**. `lib/availability.ts` turns "date + minutes after midnight" into a real instant *in the business's timezone*, and stores everything in the DB as `timestamptz`. The tests in `lib/availability.test.ts` cover this, including "20:00 UTC on the 14th is already the 15th in India".

### 9. Pure functions + unit tests
The slot engine (`computeSlots`) takes all inputs as arguments: no DB and no clock. That makes it easy to test with Vitest (`npm test`). Keep business logic pure; keep I/O at the edges.

---

## Phase 2

### 10. How sign-in actually works
```
1. Sign up    browser ──POST /api/auth/sign-up/email {email, password}──► Better Auth
                 Better Auth hashes the password → `account.password` (never stored in plain text)
                 creates a row in `session` with a random token
                 replies with Set-Cookie: better-auth.session_token=…  (httpOnly: JS can't read it)
2. Every request after that, the browser sends the cookie automatically
3. Server code  getSession() → finds the session row by token → "this is user X"
4. Sign out     deletes the session row + the cookie
```
- `lib/auth.ts` is the Better Auth config; `app/api/auth/[...all]/route.ts` exposes its endpoints.
- `BETTER_AUTH_SECRET` (in `.env.local`) signs cookies so they can't be forged. Keep it private.
- `role` has `input: false`, so nobody can sign up as `{ role: "admin" }`. (We tested it.)

### 11. Two layers of protection: proxy + server check
- `proxy.ts` runs before `/account/*` and only checks "is there a session cookie?" It's fast, and signed-out users get an instant redirect.
- But a cookie can be expired or fake, so **every page and Server Action checks again** with `getSession()` / `requireUser()`. The proxy is for convenience; the real check is in the page or action.

### 12. Server Actions
`lib/actions/bookings.ts` starts with `"use server"`. The wizard imports `createBookingAction` and calls it like a normal function, and Next.js turns that into a POST request for you. Rules:
1. **Anyone can call it with anything.** Check the session first, then validate input with Zod.
2. **Send IDs, not facts.** The browser sends `serviceId`; the server looks up the *real* price. Otherwise someone could send `price: 1`.
3. After changing data, call `refresh()` (or `updateTag`) so pages show the new state.

### 13. Never trust the slot the browser picked
Between seeing a time and clicking Confirm, someone else may book it. So `createBooking` (`lib/bookings.ts`):
1. re-loads the service and staff fresh from the DB,
2. re-runs the slot engine for that day: is this start time still offered?
3. inserts, and if Postgres rejects it (error `23P01`) tries the next free professional,
4. otherwise returns "that time was just taken", and the wizard reopens the time picker.

### 14. The exclusion constraint (the interview story)
Steps 1–2 above still have a race: two requests can both pass the check, then both insert. The only real fix is to make the **database** refuse overlaps:
```sql
EXCLUDE USING gist (staff_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)
WHERE (status <> 'cancelled')
```
"No two non-cancelled bookings may have the same staff_id AND overlapping time ranges." `'[)'` means the end is exclusive, so 10:00–10:30 and 10:30–11:00 don't clash. Drizzle can't express this, so it's a hand-written migration: `drizzle/0002_booking_no_overlap.sql`.

Proof: `npm run test:race` fires 10 identical bookings at the same instant → 1 succeeds, 9 are blocked.

### 15. `cache()` vs `'use cache'`
- `cache()` from React: remember a result **for one request** (e.g. `getSession()` called by the header, the page and an action → one DB lookup).
- `'use cache'`: share a result **across all requests and users** (e.g. the business list).
- Never put user-specific data in `'use cache'`. You'd show one person's session to everyone.

### 16. Why every page is now "◐ partial"
The header shows "Hi, Name" or "Sign in", which depends on cookies. That bit is in `<Suspense>`, so each page's static shell is prerendered and only the user menu streams in. One personal widget doesn't make the whole site dynamic.

## UI polish

### 17. Real photos with `next/image`
- **Where the photos come from:** Unsplash (free under the Unsplash License). Each business's photo URL is stored in the new `business.image_url` column (migration `0003`). If it's empty, `Cover` falls back to the generated gradient art.
- **Why `<Image>` and not `<img>`:** Next's image optimizer (`/_next/image?url=…&w=…`) downloads the original once, resizes it, converts it to AVIF/WebP for browsers that support them, and caches it. Phones get small files and big screens get big ones.
- **`sizes`** tells the browser how wide the image will be on screen (e.g. `"(min-width: 1024px) 360px, 100vw"`), so it picks the right file from the `srcset`. Without it, a `fill` image assumes full screen width and downloads a far bigger file than needed.
- **`fill`** makes the image cover its parent (which must be `position: relative`); `object-cover` crops it neatly.
- **`preload`** (new in Next 16, replaces the deprecated `priority`) is only for the main above-the-fold image, here the business page cover. Everything else lazy-loads as you scroll.
- **`images.remotePatterns`** in `next.config.ts` is an allow-list. Only `images.unsplash.com/photo-…` URLs with our exact query string are accepted; anything else gets a 400. Without the list, anyone could use your server to resize any image on the internet.
