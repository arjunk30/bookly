/**
 * Booking writes and the customer's booking list.
 *
 * Golden rule for writes: NEVER trust the browser. The client sends only IDs
 * and a start time. We re-load the service (for the real price and duration),
 * re-check opening hours and availability on the server, and finally let the
 * database's exclusion constraint settle any race between two customers.
 */
import "server-only";
import { and, asc, desc, eq, gt, inArray } from "drizzle-orm";
import { computeSlots, dateInTz, dayOfWeek, zonedTime } from "@/lib/availability";
import { db } from "@/lib/db";
import { bookings, businesses, services, staff } from "@/lib/db/schema";
import { getBusyIntervals } from "@/lib/data/businesses";

export type CreateBookingInput = {
  userId: string;
  businessSlug: string;
  serviceId: string;
  staffId: string; // a staff id or "any"
  start: string; // ISO timestamp
};

export type CreateBookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; error: string; code: "not_found" | "unavailable" };

const UNAVAILABLE = {
  ok: false,
  code: "unavailable",
  error: "Sorry, that time was just taken. Please pick another slot.",
} as const;

/** Postgres error 23P01 = exclusion_violation (our booking_no_staff_overlap rule). */
function isOverlapError(err: unknown): boolean {
  // Drizzle wraps the driver error; the original is on `.cause`.
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23P01" || e?.cause?.code === "23P01";
}

export async function createBooking(input: CreateBookingInput): Promise<CreateBookingResult> {
  // 1. Fresh data straight from the DB (not the cached copy): this is a write path.
  const business = await db.query.businesses.findFirst({
    where: eq(businesses.slug, input.businessSlug),
    with: {
      services: { where: and(eq(services.id, input.serviceId), eq(services.active, true)) },
      staff: { where: eq(staff.active, true), orderBy: asc(staff.name) },
      hours: true,
    },
  });
  const service = business?.services[0];
  if (!business || !service) {
    return { ok: false, code: "not_found", error: "That service no longer exists." };
  }

  const staffIds =
    input.staffId === "any"
      ? business.staff.map((s) => s.id)
      : business.staff.filter((s) => s.id === input.staffId).map((s) => s.id);
  if (staffIds.length === 0) {
    return { ok: false, code: "not_found", error: "That professional is no longer available." };
  }

  // 2. Re-run the slot engine for that day: is this start time really offered and free?
  const startsAt = new Date(input.start);
  if (Number.isNaN(startsAt.getTime())) return UNAVAILABLE;
  const tz = business.timezone;
  const date = dateInTz(startsAt, tz);
  const hours = business.hours.find((h) => h.dayOfWeek === dayOfWeek(date, tz)) ?? null;
  const busy = await getBusyIntervals(
    staffIds,
    zonedTime(date, 0, tz),
    zonedTime(date, 24 * 60, tz),
  );
  const slot = computeSlots({
    date,
    timezone: tz,
    hours,
    durationMin: service.durationMin,
    staffIds,
    busy,
    now: new Date(),
  }).find((s) => s.start === startsAt.toISOString());
  if (!slot) return UNAVAILABLE;

  // 3. Insert. If someone else grabbed the same staff+time a millisecond ago,
  //    Postgres rejects us (23P01) and we try the next free professional.
  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  for (const staffId of slot.staffIds) {
    try {
      const [row] = await db
        .insert(bookings)
        .values({
          businessId: business.id,
          serviceId: service.id,
          staffId,
          customerId: input.userId,
          startsAt,
          endsAt,
          status: "confirmed", // Phase 4: "pending" until payment succeeds
          pricePaise: service.pricePaise, // snapshot of today's price
        })
        .returning({ id: bookings.id });
      return { ok: true, bookingId: row.id };
    } catch (err) {
      if (isOverlapError(err)) continue;
      throw err;
    }
  }
  return UNAVAILABLE;
}

/** Cancel one of the user's own upcoming bookings. Returns false if not allowed. */
export async function cancelBooking(userId: string, bookingId: string): Promise<boolean> {
  const rows = await db
    .update(bookings)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.customerId, userId), // only your own bookings…
        inArray(bookings.status, ["pending", "confirmed"]),
        gt(bookings.startsAt, new Date()), // …and only future ones
      ),
    )
    .returning({ id: bookings.id });
  return rows.length > 0;
}

/** Everything the "My bookings" page shows, in one query. */
export async function listBookingsForUser(userId: string) {
  const now = new Date();
  const rows = await db
    .select({
      id: bookings.id,
      startsAt: bookings.startsAt,
      endsAt: bookings.endsAt,
      status: bookings.status,
      pricePaise: bookings.pricePaise,
      businessName: businesses.name,
      businessSlug: businesses.slug,
      businessAddress: businesses.address,
      businessCity: businesses.city,
      timezone: businesses.timezone,
      serviceName: services.name,
      staffName: staff.name,
    })
    .from(bookings)
    .innerJoin(businesses, eq(businesses.id, bookings.businessId))
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .innerJoin(staff, eq(staff.id, bookings.staffId))
    .where(eq(bookings.customerId, userId))
    .orderBy(desc(bookings.startsAt));

  return {
    upcoming: rows
      .filter((b) => b.startsAt > now && b.status !== "cancelled")
      .reverse(), // soonest first
    past: rows.filter((b) => b.startsAt <= now || b.status === "cancelled"),
  };
}

export type BookingListItem = Awaited<ReturnType<typeof listBookingsForUser>>["upcoming"][number];
