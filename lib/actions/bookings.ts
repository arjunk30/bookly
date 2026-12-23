"use server";

/**
 * Server Actions: functions that run on the server but can be called from the
 * browser like normal async functions. Next.js turns each export into a
 * secure POST endpoint for us.
 *
 * Treat every argument as untrusted user input: anyone can call these with
 * anything. So each action (1) checks who's signed in and (2) validates input.
 */
import { refresh } from "next/cache";
import { z } from "zod";
import { cancelBooking, createBooking, type CreateBookingResult } from "@/lib/bookings";
import { getSession } from "@/lib/session";

const createSchema = z.object({
  businessSlug: z.string().min(1).max(100),
  serviceId: z.uuid(),
  staffId: z.union([z.literal("any"), z.uuid()]),
  start: z.iso.datetime(),
});

export type CreateBookingActionResult =
  | CreateBookingResult
  | { ok: false; code: "unauthenticated" | "invalid"; error: string };

export async function createBookingAction(input: unknown): Promise<CreateBookingActionResult> {
  const session = await getSession();
  if (!session) {
    return { ok: false, code: "unauthenticated", error: "Please sign in to book." };
  }

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "invalid", error: "Something was wrong with that booking. Please try again." };
  }

  return createBooking({ ...parsed.data, userId: session.user.id });
}

export async function cancelBookingAction(bookingId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Please sign in." };
  if (!z.uuid().safeParse(bookingId).success) return { ok: false, error: "Invalid booking." };

  const cancelled = await cancelBooking(session.user.id, bookingId);
  if (!cancelled) return { ok: false, error: "This booking can't be cancelled." };

  refresh(); // re-render the current page so the list updates
  return { ok: true };
}
