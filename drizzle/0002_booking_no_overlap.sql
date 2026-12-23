-- Double-booking protection, enforced by Postgres itself.
--
-- Checking "is this slot free?" in app code and then inserting has a race:
-- two customers can both see the slot as free and both insert. An EXCLUSION
-- constraint makes the database reject the second insert atomically:
--
--   "no two rows may have the same staff_id AND overlapping time ranges"
--
-- tstzrange(starts_at, ends_at, '[)') = start included, end excluded, so a
-- 10:00–10:30 booking and a 10:30–11:00 booking do NOT overlap.
-- Cancelled bookings are ignored, so their time frees up again.
-- btree_gist lets a GiST index compare plain values (staff_id =) alongside ranges (&&).

CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint

ALTER TABLE "booking"
  ADD CONSTRAINT "booking_ends_after_starts" CHECK ("ends_at" > "starts_at");--> statement-breakpoint

ALTER TABLE "booking"
  ADD CONSTRAINT "booking_no_staff_overlap"
  EXCLUDE USING gist (
    "staff_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  )
  WHERE ("status" <> 'cancelled');
