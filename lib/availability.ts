/**
 * Slot engine: "which start times can a customer book on a given day?"
 *
 * Pure function: no database, no React, no clock reads. Everything it needs is
 * passed in, which makes it trivial to unit test (see availability.test.ts).
 *
 * All wall-clock times are interpreted in the business's timezone, so a salon
 * in Mumbai shows 10:00 slots even if the server runs in UTC.
 */
import { TZDate } from "@date-fns/tz";

export type BusyInterval = { staffId: string; start: Date; end: Date };

export type Slot = {
  /** ISO timestamp (UTC) of the slot start */
  start: string;
  /** Staff members free for the whole duration of this slot */
  staffIds: string[];
};

export type ComputeSlotsInput = {
  /** Calendar day in the business's timezone, "YYYY-MM-DD" */
  date: string;
  timezone: string;
  /** Opening hours for that weekday, or null if closed */
  hours: { openMinute: number; closeMinute: number } | null;
  durationMin: number;
  staffIds: string[];
  busy: BusyInterval[];
  now: Date;
  /** Distance between possible start times */
  stepMin?: number;
  /** Customers can't book a slot starting sooner than this */
  minLeadMin?: number;
};

/** Converts "YYYY-MM-DD" + minutes-after-midnight in `timezone` to a real instant. */
export function zonedTime(date: string, minute: number, timezone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const zoned = new TZDate(y, m - 1, d, Math.floor(minute / 60), minute % 60, 0, timezone);
  return new Date(zoned.getTime()); // plain Date: serialises as UTC "…Z"
}

/** The calendar date ("YYYY-MM-DD") an instant falls on in `timezone`. */
export function dateInTz(instant: Date, timezone: string): string {
  const z = new TZDate(instant.getTime(), timezone);
  const mm = String(z.getMonth() + 1).padStart(2, "0");
  const dd = String(z.getDate()).padStart(2, "0");
  return `${z.getFullYear()}-${mm}-${dd}`;
}

/** Adds whole days to a "YYYY-MM-DD" string (calendar math, timezone-free). */
export function addDaysToDate(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday, for a calendar date in `timezone`. */
export function dayOfWeek(date: string, timezone: string): number {
  return new TZDate(zonedTime(date, 12 * 60, timezone).getTime(), timezone).getDay();
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && bStart < aEnd;

export function computeSlots({
  date,
  timezone,
  hours,
  durationMin,
  staffIds,
  busy,
  now,
  stepMin = 15,
  minLeadMin = 30,
}: ComputeSlotsInput): Slot[] {
  if (!hours || staffIds.length === 0 || durationMin <= 0) return [];

  const earliest = now.getTime() + minLeadMin * 60_000;
  const slots: Slot[] = [];

  for (let m = hours.openMinute; m + durationMin <= hours.closeMinute; m += stepMin) {
    const start = zonedTime(date, m, timezone).getTime();
    const end = start + durationMin * 60_000;
    if (start < earliest) continue;

    const free = staffIds.filter(
      (id) =>
        !busy.some(
          (b) => b.staffId === id && overlaps(start, end, b.start.getTime(), b.end.getTime()),
        ),
    );

    if (free.length > 0) slots.push({ start: new Date(start).toISOString(), staffIds: free });
  }

  return slots;
}
