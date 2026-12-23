import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { BusinessCard, BusinessGridSkeleton } from "@/components/business-card";
import { CategoryIcon } from "@/components/category";
import { buttonClass } from "@/components/ui/button";
import { listBusinesses, listCities } from "@/lib/data/businesses";
import type { BusinessCategory } from "@/lib/db/schema";
import { CATEGORIES, isCategory } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Explore" };

/**
 * /businesses?category=salon&city=Mumbai
 *
 * The filters live in the URL (searchParams), not in React state. That means:
 *  - links are shareable and the back button works
 *  - the server renders the filtered list, so no client-side fetching
 *
 * `searchParams` is a request-time value, so we read it inside <Suspense>.
 * The heading and skeleton are prerendered; the results stream in.
 */
export default function BusinessesPage({ searchParams }: PageProps<"/businesses">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-sm font-medium text-brand-600">Explore</p>
      <h1 className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">
        Find your <span className="font-display font-normal italic">next favourite</span> place
      </h1>
      <Suspense
        fallback={
          <div className="mt-8">
            <div className="mb-10 h-24 animate-pulse rounded-3xl bg-stone-200/60" />
            <BusinessGridSkeleton />
          </div>
        }
      >
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/businesses">, "searchParams">) {
  const params = await searchParams;
  const category = isCategory(params.category) ? params.category : undefined;
  const city = typeof params.city === "string" && params.city ? params.city : undefined;

  const [businesses, cities] = await Promise.all([
    listBusinesses({ category, city }),
    listCities(),
  ]);

  const href = (next: { category?: string; city?: string }) => {
    const qs = new URLSearchParams();
    if (next.category) qs.set("category", next.category);
    if (next.city) qs.set("city", next.city);
    const s = qs.toString();
    return s ? `/businesses?${s}` : "/businesses";
  };

  const summary = [category && CATEGORIES[category].label.toLowerCase(), city && `in ${city}`]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div className="mt-8 space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-soft sm:p-5">
        <FilterRow label="Treatment">
          <Chip href={href({ city })} active={!category}>All</Chip>
          {(Object.keys(CATEGORIES) as BusinessCategory[]).map((value) => (
            <Chip key={value} href={href({ category: value, city })} active={category === value}>
              <CategoryIcon category={value} className="size-3.5" />
              {CATEGORIES[value].label}
            </Chip>
          ))}
        </FilterRow>
        <div className="h-px bg-stone-100" />
        <FilterRow label="City">
          <Chip href={href({ category })} active={!city}>Anywhere</Chip>
          {cities.map((c) => (
            <Chip key={c} href={href({ category, city: c })} active={city === c}>
              {c}
            </Chip>
          ))}
        </FilterRow>
      </div>

      <div className="mt-10 flex items-baseline justify-between">
        <p className="text-sm text-stone-500">
          <strong className="font-semibold text-ink">{businesses.length}</strong>{" "}
          {businesses.length === 1 ? "place" : "places"}
          {summary && ` · ${summary}`}
        </p>
        {(category || city) && (
          <Link href="/businesses" scroll={false} className="text-sm font-medium text-stone-500 hover:text-ink">
            Clear filters
          </Link>
        )}
      </div>

      {businesses.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-stone-300 bg-white/50 px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-stone-100 text-stone-500">
            <SearchX className="size-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-semibold">Nothing here yet</h2>
          <p className="mt-1 max-w-sm text-sm text-stone-500">
            No {summary || "places"} on Bookly right now. Try another city or treatment.
          </p>
          <Link href="/businesses" className={buttonClass({ variant: "outline", className: "mt-6" })}>
            Show everything
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </div>
      )}
    </>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <span className="w-24 shrink-0 text-xs font-medium uppercase tracking-wider text-stone-400">{label}</span>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">{children}</div>
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition",
        active
          ? "border-ink bg-ink text-white"
          : "border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
