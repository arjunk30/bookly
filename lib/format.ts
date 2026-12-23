/** Small display helpers shared by Server and Client Components. */
import type { BusinessCategory } from "@/lib/db/schema";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatPrice = (paise: number) => rupees.format(paise / 100);

export function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** 570 → "9:30 AM" */
export function formatMinute(minute: number) {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${suffix}`;
}

/** ISO instant → "10:30 AM" in the business's timezone */
export const formatTime = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone }).format(
    new Date(iso),
  );

export const formatRating = (x10: number) => (x10 / 10).toFixed(1);

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Category labels. Icons and colours live in components/category.tsx. */
export const CATEGORIES: Record<BusinessCategory, { label: string }> = {
  salon: { label: "Hair Salons" },
  barber: { label: "Barbers" },
  spa: { label: "Spa & Massage" },
  nails: { label: "Nails" },
  clinic: { label: "Clinics" },
  fitness: { label: "Fitness" },
};

export const isCategory = (v: unknown): v is BusinessCategory =>
  typeof v === "string" && v in CATEGORIES;
