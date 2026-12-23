"use client";

/**
 * "use client" marks the boundary: this component and everything it imports
 * run in the browser too, so they can use state, effects and event handlers.
 * Keep client components as small as possible; the rest of the page stays
 * server-rendered and ships no JS.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check, Clock, Loader2, Lock, UserRound } from "lucide-react";
import { Cover } from "@/components/category";
import { buttonClass } from "@/components/ui/button";
import { createBookingAction } from "@/lib/actions/bookings";
import { addDaysToDate, dateInTz } from "@/lib/availability";
import type { BusinessCategory } from "@/lib/db/schema";
import { formatDuration, formatPrice, formatTime } from "@/lib/format";
import { useShallow } from "zustand/react/shallow";
import { useBookingStore, type BookingStep, type SelectedSlot } from "@/lib/stores/booking-store";
import { cn } from "@/lib/utils";
import { useSlots } from "./use-slots";

export type BookingBusiness = {
  slug: string;
  name: string;
  category: BusinessCategory;
  imageUrl: string | null;
  timezone: string;
  services: { id: string; name: string; durationMin: number; pricePaise: number }[];
  staff: { id: string; name: string; title: string }[];
  openDays: number[];
};

type Viewer = { name: string } | null;

type Props = { business: BookingBusiness; preselectServiceId: string | null; viewer: Viewer };

const STEPS: { id: BookingStep; label: string }[] = [
  { id: "service", label: "Service" },
  { id: "staff", label: "Professional" },
  { id: "time", label: "Date & time" },
  { id: "review", label: "Review" },
];

export function BookingWizard({ business, preselectServiceId, viewer }: Props) {
  const [ready, setReady] = useState(false);

  // Load the saved selection from sessionStorage *after* the first render,
  // then reset it if it belonged to a different business.
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(useBookingStore.persist.rehydrate()).then(() => {
      if (cancelled) return;
      const validPreselect = business.services.some((s) => s.id === preselectServiceId)
        ? preselectServiceId
        : null;
      useBookingStore.getState().init(business.slug, validPreselect);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [business, preselectServiceId]);

  if (!ready) {
    return <div className="mt-8 h-96 animate-pulse rounded-3xl bg-stone-200/60" />;
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
      {/* min-w-0: lets this column shrink so the scrollable date strip can't
          push the page wider than the screen */}
      <div className="min-w-0 space-y-4">
        <Stepper />
        <ServiceStep business={business} />
        <StaffStep business={business} />
        <TimeStep business={business} />
        <ReviewStep business={business} viewer={viewer} />
      </div>
      <Summary business={business} />
    </div>
  );
}

// ---------- Stepper ----------

function Stepper() {
  const step = useBookingStore((s) => s.step);
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center gap-2 rounded-full border border-stone-200/80 bg-white p-1.5 text-sm shadow-soft">
      {STEPS.map((s, i) => (
        <li
          key={s.id}
          aria-current={i === current ? "step" : undefined}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-full px-2 py-1.5 transition",
            i === current && "bg-ink text-white",
          )}
        >
          <span
            className={cn(
              "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
              i < current ? "bg-emerald-500 text-white" : i === current ? "bg-white text-ink" : "bg-stone-100 text-stone-500",
            )}
          >
            {i < current ? <Check className="size-3" strokeWidth={3} aria-hidden /> : i + 1}
          </span>
          <span className={cn("hidden sm:inline", i === current ? "font-medium" : "text-stone-500")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

// ---------- Shared step shell ----------

function StepCard({
  id,
  title,
  done,
  doneLabel,
  children,
}: {
  id: BookingStep;
  title: string;
  done: boolean;
  doneLabel?: string;
  children: React.ReactNode;
}) {
  const step = useBookingStore((s) => s.step);
  const goTo = useBookingStore((s) => s.goTo);
  const open = step === id;
  const number = STEPS.findIndex((s) => s.id === id) + 1;

  return (
    <section
      className={cn(
        "rounded-3xl border bg-white transition",
        open ? "border-stone-300 shadow-lift" : "border-stone-200/80 shadow-soft",
      )}
    >
      <header className="flex items-center justify-between gap-4 p-5 sm:px-6">
        <h2 className="flex min-w-0 items-center gap-3 font-semibold">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-xs",
              done && !open ? "bg-emerald-500 text-white" : open ? "bg-ink text-white" : "bg-stone-100 text-stone-500",
            )}
          >
            {done && !open ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : number}
          </span>
          {title}
        </h2>
        {!open && done && (
          <button type="button" onClick={() => goTo(id)} className="flex min-w-0 items-center gap-2 text-sm font-medium text-brand-700 hover:underline">
            {doneLabel ? <span className="truncate font-normal text-stone-500">{doneLabel}</span> : null}
            Change
          </button>
        )}
      </header>
      {open && <div className="px-5 pb-6 sm:px-6">{children}</div>}
    </section>
  );
}

// ---------- Step 1: service ----------

function ServiceStep({ business }: { business: BookingBusiness }) {
  const serviceId = useBookingStore((s) => s.serviceId);
  const selectService = useBookingStore((s) => s.selectService);
  const selected = business.services.find((s) => s.id === serviceId);

  return (
    <StepCard id="service" title="Choose a service" done={!!selected} doneLabel={selected?.name}>
      <div className="grid gap-2 sm:grid-cols-2">
        {business.services.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => selectService(s.id)}
            aria-pressed={s.id === serviceId}
            className={cn(
              "rounded-2xl border p-4 text-left transition hover:border-stone-400",
              s.id === serviceId ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600" : "border-stone-200",
            )}
          >
            <span className="block font-medium">{s.name}</span>
            <span className="mt-1 flex items-center justify-between text-sm text-stone-600">
              <span className="flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden /> {formatDuration(s.durationMin)}
              </span>
              <span className="font-semibold text-stone-900">{formatPrice(s.pricePaise)}</span>
            </span>
          </button>
        ))}
      </div>
    </StepCard>
  );
}

// ---------- Step 2: staff ----------

function StaffStep({ business }: { business: BookingBusiness }) {
  const serviceId = useBookingStore((s) => s.serviceId);
  const staffId = useBookingStore((s) => s.staffId);
  const step = useBookingStore((s) => s.step);
  const selectStaff = useBookingStore((s) => s.selectStaff);

  const options = [
    { id: "any", name: "Any professional", title: "Maximum availability" },
    ...business.staff,
  ];
  const selected = options.find((o) => o.id === staffId);
  const reached = !!serviceId && step !== "service";

  return (
    <StepCard id="staff" title="Choose a professional" done={reached} doneLabel={selected?.name}>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectStaff(p.id)}
            aria-pressed={p.id === staffId}
            className={cn(
              "flex items-center gap-3 rounded-2xl border p-3 text-left transition hover:border-stone-400",
              p.id === staffId ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600" : "border-stone-200",
            )}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 font-semibold text-white">
              {p.id === "any" ? <UserRound className="size-5" aria-hidden /> : p.name.replace("Dr. ", "").charAt(0)}
            </span>
            <span>
              <span className="block text-sm font-medium">{p.name}</span>
              <span className="block text-xs text-stone-500">{p.title}</span>
            </span>
          </button>
        ))}
      </div>
    </StepCard>
  );
}

// ---------- Step 3: date & time ----------

const DAYS_SHOWN = 14;

function TimeStep({ business }: { business: BookingBusiness }) {
  // useShallow: re-render only when one of these five fields changes
  const { serviceId, staffId, date, slot, step } = useBookingStore(
    useShallow((s) => ({ serviceId: s.serviceId, staffId: s.staffId, date: s.date, slot: s.slot, step: s.step })),
  );
  const selectDate = useBookingStore((s) => s.selectDate);
  const selectSlot = useBookingStore((s) => s.selectSlot);
  const notice = useBookingStore((s) => s.notice);

  // Today in the *business's* timezone, then the next two weeks.
  const [today] = useState(() => dateInTz(new Date(), business.timezone));
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDaysToDate(today, i));
  const activeDate = date && date >= today ? date : days.find((d) => isOpen(d, business.openDays)) ?? today;

  const slots = useSlots(
    serviceId && step === "time"
      ? { business: business.slug, service: serviceId, staff: staffId, date: activeDate }
      : null,
  );

  const done = !!slot;
  const doneLabel = slot
    ? `${dayLabel(activeDate).weekday} ${dayLabel(activeDate).day} ${dayLabel(activeDate).month}, ${formatTime(slot.start, business.timezone)}`
    : undefined;

  return (
    <StepCard id="time" title="Pick a date & time" done={done} doneLabel={doneLabel}>
      {notice && (
        <p role="alert" className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          {notice}
        </p>
      )}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1 [mask-image:linear-gradient(to_right,black_88%,transparent)]">
        {days.map((d) => {
          const open = isOpen(d, business.openDays);
          const { weekday, day, month } = dayLabel(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!open}
              onClick={() => selectDate(d)}
              aria-pressed={d === activeDate}
              className={cn(
                "flex w-[60px] shrink-0 flex-col items-center rounded-2xl border py-2.5 text-sm transition",
                d === activeDate
                  ? "border-ink bg-ink text-white shadow-soft"
                  : "border-stone-200 hover:border-stone-400 disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:text-stone-300",
              )}
            >
              <span className="text-[11px] uppercase tracking-wide opacity-70">{weekday}</span>
              <span className="text-lg font-semibold leading-tight">{day}</span>
              <span className="text-[11px] opacity-70">{open ? month : "Closed"}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 min-h-24">
        {slots.status === "loading" && (
          <p className="flex items-center gap-2 text-sm text-stone-500">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Checking availability…
          </p>
        )}
        {slots.status === "error" && <p className="text-sm text-red-600">{slots.message}</p>}
        {slots.status === "ok" && slots.slots.length === 0 && (
          <p className="text-sm text-stone-500">No free times on this day. Try another date or professional.</p>
        )}
        {slots.status === "ok" && slots.slots.length > 0 && (
          <div className="space-y-5">
            {groupByPartOfDay(slots.slots, business.timezone).map(({ label, items }) => (
              <div key={label}>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-stone-400">
                  {label} <span className="normal-case tracking-normal">· {items.length}</span>
                </p>
                <div data-slot-grid className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {items.map((s) => (
              <button
                key={s.start}
                type="button"
                onClick={() => {
                  if (date !== activeDate) selectDate(activeDate);
                  selectSlot(s);
                }}
                className={cn(
                  "rounded-xl border py-2.5 text-sm font-medium tabular-nums transition hover:border-brand-500 hover:text-brand-700",
                  slot?.start === s.start ? "border-brand-600 bg-brand-600 text-white hover:text-white" : "border-stone-200",
                )}
              >
                {formatTime(s.start, business.timezone)}
              </button>
            ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StepCard>
  );
}

/** Splits slots into Morning / Afternoon / Evening (in the business's timezone). */
function groupByPartOfDay(slots: SelectedSlot[], timeZone: string) {
  const hourOf = (iso: string) =>
    Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(iso)));
  const groups = [
    { label: "Morning", items: [] as SelectedSlot[] },
    { label: "Afternoon", items: [] as SelectedSlot[] },
    { label: "Evening", items: [] as SelectedSlot[] },
  ];
  for (const s of slots) {
    const h = hourOf(s.start);
    groups[h < 12 ? 0 : h < 17 ? 1 : 2].items.push(s);
  }
  return groups.filter((g) => g.items.length > 0);
}

function isOpen(date: string, openDays: number[]) {
  // A "YYYY-MM-DD" string is timezone-free, so read its weekday in UTC.
  return openDays.includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}

function dayLabel(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "UTC" }).format(d);
  return { weekday: fmt({ weekday: "short" }), day: fmt({ day: "numeric" }), month: fmt({ month: "short" }) };
}

// ---------- Step 4: review ----------

function ReviewStep({ business, viewer }: { business: BookingBusiness; viewer: Viewer }) {
  const router = useRouter();
  const { serviceId, staffId, slot } = useBookingStore(
    useShallow((s) => ({ serviceId: s.serviceId, staffId: s.staffId, slot: s.slot })),
  );
  const [error, setError] = useState<string | null>(null);
  // useTransition gives us `pending` while the Server Action runs.
  const [pending, startTransition] = useTransition();

  if (!slot || !serviceId) {
    return <StepCard id="review" title="Review & confirm" done={false}>{null}</StepCard>;
  }

  // Signed out: send them to sign in and back here. Their picks survive the
  // round trip because the Zustand store is persisted to sessionStorage.
  if (!viewer) {
    const back = encodeURIComponent(`/b/${business.slug}/book`);
    return (
      <StepCard id="review" title="Review & confirm" done={false}>
        <div className="space-y-3">
          <p className="text-sm text-stone-600">Sign in to confirm. We&apos;ll keep your selection.</p>
          <Link href={`/sign-in?redirectTo=${back}`} className={buttonClass({ size: "lg", className: "w-full" })}>
            <Lock className="size-4" aria-hidden /> Sign in to confirm
          </Link>
          <p className="text-center text-sm text-stone-600">
            New here?{" "}
            <Link href={`/sign-up?redirectTo=${back}`} className="font-medium text-brand-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </StepCard>
    );
  }

  function confirm() {
    setError(null);
    startTransition(async () => {
      // Calling a Server Action looks like calling a normal async function,
      // but it runs on the server. We send only IDs and the time; the server
      // looks up the real price itself.
      const result = await createBookingAction({
        businessSlug: business.slug,
        serviceId,
        staffId,
        start: slot!.start,
      });

      if (result.ok) {
        useBookingStore.getState().reset();
        router.push(`/account/bookings?booked=${result.bookingId}`);
        return;
      }
      if (result.code === "unavailable") {
        // Someone beat us to it: drop the stale slot and reopen the time
        // picker (it fetches fresh availability and shows the notice).
        const store = useBookingStore.getState();
        if (store.date) store.selectDate(store.date); // also clears `slot`
        store.setNotice(result.error);
        store.goTo("time");
        return;
      }
      setError(result.error);
    });
  }

  return (
    <StepCard id="review" title="Review & confirm" done={false}>
      <div className="space-y-4">
        <p className="text-sm text-stone-600">
          Booking as <strong>{viewer.name}</strong>. Pay at {business.name} after your appointment.
        </p>
        {error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</p>
        )}
        <button
          type="button"
          onClick={confirm}
          disabled={pending}
          className={buttonClass({ size: "lg", className: "w-full" })}
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
          {pending ? "Booking…" : "Confirm booking"}
        </button>
      </div>
    </StepCard>
  );
}

// ---------- Summary sidebar ----------

function Summary({ business }: { business: BookingBusiness }) {
  const { serviceId, staffId, slot } = useBookingStore(
    useShallow((s) => ({ serviceId: s.serviceId, staffId: s.staffId, slot: s.slot })),
  );
  const service = business.services.find((s) => s.id === serviceId);
  const assignedId = staffId === "any" ? slot?.staffIds[0] : staffId;
  const professional = business.staff.find((p) => p.id === assignedId);

  return (
    <aside className="h-fit overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-lift lg:sticky lg:top-24">
      <div className="flex items-center gap-3 border-b border-stone-100 p-4">
        <Cover seed={business.slug} category={business.category} image={business.imageUrl} sizes="56px" className="size-14 shrink-0 rounded-2xl" iconClassName="size-12 -bottom-2 -right-2" />
        <div className="min-w-0">
          <p className="text-xs text-stone-500">Your booking at</p>
          <h2 className="truncate font-semibold">{business.name}</h2>
        </div>
      </div>
      <dl className="space-y-3 p-5 text-sm">
        <Row label="Service" value={service ? `${service.name} · ${formatDuration(service.durationMin)}` : "—"} />
        <Row
          label="Professional"
          value={professional ? professional.name : staffId === "any" ? "Any professional" : "—"}
        />
        <Row
          label="When"
          value={
            slot
              ? new Intl.DateTimeFormat("en-IN", {
                  weekday: "short", day: "numeric", month: "short",
                  hour: "numeric", minute: "2-digit", timeZone: business.timezone,
                }).format(new Date(slot.start))
              : "—"
          }
        />
      </dl>
      <div className="flex items-center justify-between border-t border-dashed border-stone-200 bg-stone-50/60 px-5 py-4">
        <span className="text-sm text-stone-600">Total</span>
        <span className="text-xl font-semibold tracking-tight">{service ? formatPrice(service.pricePaise) : "—"}</span>
      </div>
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-stone-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
