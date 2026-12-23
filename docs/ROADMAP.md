# Bookly Roadmap

A multi-business appointment booking marketplace: customers discover salons, barbers, spas and clinics, pick a service and a live time slot, and pay. Business owners manage services, staff, hours and bookings from a dashboard.

## ✅ Phase 1: Foundation & browsing
- Postgres schema with Drizzle (users, businesses, services, staff, hours, bookings) + migrations + seed
- Data access layer with `'use cache'`, `cacheLife`, `cacheTag`
- Home, explore (URL-based filters), business detail (`generateStaticParams` + ISR)
- Booking wizard (Zustand + `persist`) with live availability from a Route Handler
- Timezone-aware slot engine with unit tests (Vitest)

## ✅ Phase 2: Auth & real bookings
- Self-hosted Better Auth (email + password) with the Drizzle adapter on our own `user` table
- Sign-in / sign-up pages, safe `redirectTo` (blocks open redirects), header user menu, sign-out
- `proxy.ts` optimistic redirect for `/account/*` + real session check in every page/action
- `createBookingAction` Server Action: auth check → Zod → re-validate the slot on the server → insert
- **Double-booking prevention in the database**: Postgres exclusion constraint
  (`EXCLUDE USING gist (staff_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)`),
  proven by `npm run test:race` (10 concurrent inserts → exactly 1 succeeds)
- "My bookings" page with cancel; "slot just taken" recovery in the wizard
- Later: Google sign-in (needs a Google OAuth app), email verification + password reset (needs an email sender, Phase 4)

## Phase 3: Business owner dashboard
- Onboarding: create a business (multi-step form, slug generation)
- CRUD for services, staff and opening hours (Server Actions + `updateTag`)
- Calendar/day view of bookings, mark as completed / no-show
- Role-based access (owner can only touch their own business)

## Phase 4: Payments & notifications
- Razorpay (INR) or Stripe test mode checkout
- Webhook Route Handler → booking `pending` → `confirmed`
- Hold a slot for 10 minutes during payment, release if abandoned
- Confirmation emails with Resend + React Email

## Phase 5: Polish & ship
- Reviews & real ratings
- Image uploads for businesses (Vercel Blob / UploadThing)
- SEO: dynamic OG images, `sitemap.ts`, JSON-LD
- `loading.tsx` / `error.tsx` everywhere, accessibility pass
- Playwright end-to-end test of the booking flow
- GitHub Actions CI (lint, typecheck, test, build)
- Deploy to Vercel + Neon, README with screenshots & architecture diagram
