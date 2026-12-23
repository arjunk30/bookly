"use client";

/**
 * "Open now · closes 9:00 PM" / "Closed · opens Tue 11:00 AM"
 *
 * Why a Client Component? The business page is cached for an hour, so the
 * server can't know the *current* time when you view it. The browser can.
 *
 * useSyncExternalStore subscribes to "the clock": it re-checks every minute,
 * and renders nothing on the server (getServerSnapshot → null), which avoids a
 * hydration mismatch.
 */
import { useSyncExternalStore } from "react";
import { DAY_NAMES, formatMinute } from "@/lib/format";
import { cn } from "@/lib/utils";

type Hours = { dayOfWeek: number; openMinute: number; closeMinute: number };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

/** Current weekday + minute-of-day in the business's timezone. */
function nowIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return { day: WEEKDAYS.indexOf(get("weekday")), minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

function computeStatus(hours: Hours[], timeZone: string): string {
  const { day, minute } = nowIn(timeZone);
  const byDay = new Map(hours.map((h) => [h.dayOfWeek, h]));
  const today = byDay.get(day);
  if (today && minute >= today.openMinute && minute < today.closeMinute) {
    return `open|Open now|closes ${formatMinute(today.closeMinute)}`;
  }
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    const h = byDay.get(d);
    if (!h || (i === 0 && minute >= h.openMinute)) continue;
    const when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[d].slice(0, 3);
    return `closed|Closed|opens ${when} ${formatMinute(h.openMinute)}`;
  }
  return "closed|Closed|";
}

export function OpenStatus({ hours, timeZone, className }: { hours: Hours[]; timeZone: string; className?: string }) {
  const status = useSyncExternalStore(
    subscribe,
    () => computeStatus(hours, timeZone),
    () => null,
  );
  if (!status) return <span className={cn("inline-block h-5 w-40 animate-pulse rounded-full bg-stone-200/70", className)} />;

  const [kind, label, detail] = status.split("|");
  const open = kind === "open";
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span className={cn("size-2 rounded-full", open ? "bg-emerald-500 shadow-[0_0_0_3px] shadow-emerald-500/20" : "bg-stone-400")} />
      <span className={cn("font-medium", open ? "text-emerald-700" : "text-stone-600")}>{label}</span>
      {detail && <span className="text-stone-500">· {detail}</span>}
    </span>
  );
}
