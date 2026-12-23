"use client";

import { useState, useTransition } from "react";
import { cancelBookingAction } from "@/lib/actions/bookings";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-sm font-medium text-stone-500 transition hover:text-red-600">
        Cancel booking
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-stone-700">Cancel this appointment?</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await cancelBookingAction(bookingId);
            // On success the action calls refresh(), so the page re-renders
            // and this booking moves to "Past & cancelled" by itself.
            if (!result.ok) setError(result.error ?? "Could not cancel.");
          })
        }
        className="rounded-full bg-red-600 px-4 py-1.5 font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
      >
        {pending ? "Cancelling…" : "Yes, cancel"}
      </button>
      <button type="button" disabled={pending} onClick={() => setConfirming(false)} className="text-stone-500 hover:text-ink">
        Keep it
      </button>
      {error && <span role="alert" className="w-full text-red-600">{error}</span>}
    </div>
  );
}
