/**
 * GET /api/availability?business=glow-studio&service=<id>&staff=<id|any>&date=2027-01-15
 *
 * A Route Handler is Next.js's way to build a plain HTTP endpoint. We use one
 * (instead of a Server Action) because this is a *read*: GET requests can run
 * in parallel and be retried safely; Server Actions are for *writes*.
 *
 * Reading `request.nextUrl` makes this handler run on every request — exactly
 * what we want, since availability changes whenever someone books.
 */
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { addDaysToDate, computeSlots, dateInTz, dayOfWeek, zonedTime } from "@/lib/availability";
import { getBusinessBySlug, getBusyIntervals } from "@/lib/data/businesses";

const MAX_DAYS_AHEAD = 30;

const querySchema = z.object({
  business: z.string().min(1),
  service: z.uuid(),
  staff: z.union([z.literal("any"), z.uuid()]),
  date: z.iso.date(), // "YYYY-MM-DD"
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
  }
  const q = parsed.data;

  const business = await getBusinessBySlug(q.business);
  const service = business?.services.find((s) => s.id === q.service);
  if (!business || !service) {
    return NextResponse.json({ error: "Business or service not found" }, { status: 404 });
  }

  const now = new Date();
  const tz = business.timezone;
  const today = dateInTz(now, tz);
  // "YYYY-MM-DD" strings sort chronologically, so plain comparison works.
  if (q.date < today || q.date > addDaysToDate(today, MAX_DAYS_AHEAD)) {
    return NextResponse.json({ slots: [] });
  }

  const staffIds =
    q.staff === "any"
      ? business.staff.map((s) => s.id)
      : business.staff.filter((s) => s.id === q.staff).map((s) => s.id);

  const dow = dayOfWeek(q.date, tz);
  const hours = business.hours.find((h) => h.dayOfWeek === dow) ?? null;

  const dayStart = zonedTime(q.date, 0, tz);
  const dayEnd = zonedTime(q.date, 24 * 60, tz);
  const busy = await getBusyIntervals(staffIds, dayStart, dayEnd);

  const slots = computeSlots({
    date: q.date,
    timezone: tz,
    hours,
    durationMin: service.durationMin,
    staffIds,
    busy,
    now,
  });

  return NextResponse.json({ slots, timezone: tz });
}
