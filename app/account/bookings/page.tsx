import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarHeart, Clock, MapPin, PartyPopper, UserRound } from "lucide-react";
import { CancelBookingButton } from "@/components/booking/cancel-booking-button";
import { buttonClass } from "@/components/ui/button";
import { listBookingsForUser, type BookingListItem } from "@/lib/bookings";
import { formatPrice } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My bookings" };

/**
 * /account/bookings: personal, so everything below the heading is request-time
 * (cookies) and streams inside <Suspense>. proxy.ts already bounced signed-out
 * visitors, but we check again with requireUser(): never rely on the proxy alone.
 */
export default function MyBookingsPage({ searchParams }: PageProps<"/account/bookings">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-sm font-medium text-brand-600">Account</p>
      <h1 className="mt-1 text-4xl font-semibold tracking-tight">
        My <span className="font-display font-normal italic">bookings</span>
      </h1>
      <Suspense fallback={<ListSkeleton />}>
        <BookingsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function BookingsList({ searchParams }: Pick<PageProps<"/account/bookings">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/account/bookings"), searchParams]);
  const { upcoming, past } = await listBookingsForUser(user.id);
  const justBooked = typeof params.booked === "string" ? params.booked : null;

  return (
    <>
      {justBooked && upcoming.some((b) => b.id === justBooked) && (
        <div role="status" className="mt-8 flex items-center gap-4 rounded-3xl bg-emerald-600 p-5 text-white shadow-lift">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/15">
            <PartyPopper className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-semibold">You&apos;re booked!</p>
            <p className="text-sm text-emerald-50">See you there. You can cancel below if plans change.</p>
          </div>
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-400">
          Upcoming <span className="tabular-nums">· {upcoming.length}</span>
        </h2>
        {upcoming.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-stone-300 bg-white/50 px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <CalendarHeart className="size-6" aria-hidden />
            </span>
            <h3 className="mt-4 font-semibold">Nothing booked yet</h3>
            <p className="mt-1 text-sm text-stone-500">Treat yourself: your next appointment is a few taps away.</p>
            <Link href="/businesses" className={buttonClass({ className: "mt-6" })}>
              Find something to book
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-4">
            {upcoming.map((b) => (
              <BookingTicket key={b.id} booking={b} highlight={b.id === justBooked} cancellable />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-12">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-400">
            Past & cancelled <span className="tabular-nums">· {past.length}</span>
          </h2>
          <ul className="mt-4 space-y-4">
            {past.map((b) => (
              <BookingTicket key={b.id} booking={b} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const STATUS_STYLES: Record<BookingListItem["status"], string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-stone-100 text-stone-500 ring-stone-200",
  completed: "bg-sky-50 text-sky-700 ring-sky-200",
};

/** A booking styled like a ticket: date stub on the left, details on the right. */
function BookingTicket({
  booking: b,
  highlight = false,
  cancellable = false,
}: {
  booking: BookingListItem;
  highlight?: boolean;
  cancellable?: boolean;
}) {
  // Always show times in the business's timezone, not the viewer's.
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { ...o, timeZone: b.timezone }).format(b.startsAt);
  const minutes = Math.round((b.endsAt.getTime() - b.startsAt.getTime()) / 60_000);
  const cancelled = b.status === "cancelled";

  return (
    <li
      className={cn(
        "flex overflow-hidden rounded-3xl border bg-white shadow-soft",
        highlight ? "border-emerald-300 ring-4 ring-emerald-100" : "border-stone-200/80",
        cancelled && "opacity-60",
      )}
    >
      {/* date stub */}
      <div className={cn("flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-stone-200 py-5", cancelled ? "bg-stone-50" : "bg-brand-50/60")}>
        <span className="text-xs font-medium uppercase tracking-wider text-stone-500">{fmt({ month: "short" })}</span>
        <span className={cn("text-3xl font-semibold tracking-tight tabular-nums", cancelled ? "text-stone-500 line-through" : "text-brand-700")}>
          {fmt({ day: "numeric" })}
        </span>
        <span className="text-xs text-stone-500">{fmt({ weekday: "short" })}</span>
      </div>

      <div className="min-w-0 flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/b/${b.businessSlug}`} className="font-semibold hover:text-brand-700">
              {b.businessName}
            </Link>
            <p className="text-sm text-stone-600">{b.serviceName}</p>
          </div>
          <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1", STATUS_STYLES[b.status])}>
            {b.status}
          </span>
        </div>

        <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm text-stone-500 sm:grid-cols-2">
          <div className="flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden /><dt className="sr-only">Time</dt><dd>{fmt({ hour: "numeric", minute: "2-digit" })} · {minutes} min</dd></div>
          <div className="flex items-center gap-1.5"><UserRound className="size-3.5" aria-hidden /><dt className="sr-only">With</dt><dd>with {b.staffName}</dd></div>
          <div className="flex items-center gap-1.5 sm:col-span-2"><MapPin className="size-3.5" aria-hidden /><dt className="sr-only">Where</dt><dd className="truncate">{b.businessAddress}, {b.businessCity}</dd></div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
          <span className="font-semibold">{formatPrice(b.pricePaise)}</span>
          {cancellable && <CancelBookingButton bookingId={b.id} />}
        </div>
      </div>
    </li>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-10 space-y-4">
      {[0, 1].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-3xl bg-stone-200/60" />
      ))}
    </div>
  );
}
