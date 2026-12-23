import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck2, Check, MapPin, Search, ShieldCheck, Star, Zap } from "lucide-react";
import { BusinessCard } from "@/components/business-card";
import { CATEGORY_STYLE, CategoryIcon, Cover } from "@/components/category";
import { buttonClass } from "@/components/ui/button";
import { listBusinesses, listCities, type BusinessListItem } from "@/lib/data/businesses";
import type { BusinessCategory } from "@/lib/db/schema";
import { CATEGORIES, formatPrice, formatRating } from "@/lib/format";
import { CATEGORY_IMAGES } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Home page: a Server Component (the default in the App Router).
 *
 * It's async and queries the database directly, with no API layer and no useEffect.
 * Because listBusinesses/listCities use 'use cache', Next.js can prerender this
 * page at build time and serve it as static HTML.
 */
export default async function HomePage() {
  const [businesses, cities] = await Promise.all([listBusinesses(), listCities()]);
  const featured = businesses.slice(0, 6);
  const countByCategory = businesses.reduce<Partial<Record<BusinessCategory, number>>>((acc, b) => {
    acc[b.category] = (acc[b.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        {/* soft background glow */}
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-200/60 via-rose-100/60 to-amber-100/60 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/70 px-3 py-1 text-xs font-medium text-stone-600 shadow-soft backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Live availability across {cities.length} cities
            </span>

            <h1 className="mt-6 text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[68px]">
              Self-care, <span className="font-display font-normal italic tracking-normal text-brand-600">booked in seconds.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-stone-600">
              Find top-rated salons, barbers, spas and clinics near you. See real open times and confirm instantly.
            </p>

            {/* A plain GET form: submitting navigates to /businesses?category=…&city=…
                It works even before JavaScript loads. */}
            <form
              action="/businesses"
              className="mt-8 flex max-w-xl flex-col gap-1 rounded-3xl border border-stone-200 bg-white p-1.5 shadow-lift sm:flex-row sm:items-center sm:rounded-full"
            >
              <label className="flex flex-1 items-center gap-2 rounded-full px-4 py-2.5 transition hover:bg-stone-50">
                <Search className="size-4 shrink-0 text-stone-400" aria-hidden />
                <span className="sr-only">Category</span>
                <select name="category" className="w-full cursor-pointer bg-transparent text-sm font-medium outline-none">
                  <option value="">All treatments</option>
                  {Object.entries(CATEGORIES).map(([value, c]) => (
                    <option key={value} value={value}>{c.label}</option>
                  ))}
                </select>
              </label>
              <span className="mx-1 hidden h-6 w-px bg-stone-200 sm:block" aria-hidden />
              <label className="flex flex-1 items-center gap-2 rounded-full px-4 py-2.5 transition hover:bg-stone-50">
                <MapPin className="size-4 shrink-0 text-stone-400" aria-hidden />
                <span className="sr-only">City</span>
                <select name="city" className="w-full cursor-pointer bg-transparent text-sm font-medium outline-none">
                  <option value="">Any city</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className={buttonClass({ size: "md", className: "h-12 px-6" })}>
                Search
              </button>
            </form>

            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-stone-500">
              <div className="flex items-center gap-2"><Zap className="size-4 text-brand-600" aria-hidden /><dt className="sr-only">Speed</dt><dd>Book in under a minute</dd></div>
              <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand-600" aria-hidden /><dt className="sr-only">Guarantee</dt><dd>No double bookings, ever</dd></div>
              <div className="flex items-center gap-2"><Star className="size-4 text-brand-600" aria-hidden /><dt className="sr-only">Quality</dt><dd>Top-rated venues only</dd></div>
            </dl>
          </div>

          {featured[0] && <HeroPreview business={featured[0]} />}
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <SectionHeading eyebrow="Categories" title="What are you in the mood for?" />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {(Object.keys(CATEGORIES) as BusinessCategory[]).map((value) => (
            <Link
              key={value}
              href={`/businesses?category=${value}`}
              className="group relative isolate flex h-44 w-36 shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl bg-stone-200 p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:w-auto"
            >
              <Image
                src={CATEGORY_IMAGES[value]}
                alt=""
                fill
                sizes="(min-width: 1024px) 180px, (min-width: 640px) 33vw, 144px"
                className="-z-10 object-cover transition duration-500 group-hover:scale-105"
              />
              {/* darken the bottom so the white text stays readable on any photo */}
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <span className={cn("grid size-9 place-items-center rounded-xl ring-1", CATEGORY_STYLE[value].tint)}>
                <CategoryIcon category={value} className="size-4" />
              </span>
              <span className="text-white">
                <span className="block text-sm font-semibold">{CATEGORIES[value].label}</span>
                <span className="text-xs text-white/75">
                  {countByCategory[value] ?? 0} {countByCategory[value] === 1 ? "place" : "places"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Featured ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <SectionHeading eyebrow="Top rated" title="Loved by locals" />
          <Link href="/businesses" className="group hidden items-center gap-1 text-sm font-medium text-stone-600 hover:text-ink sm:flex">
            View all <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </div>
        <Link href="/businesses" className={buttonClass({ variant: "outline", className: "mt-8 w-full sm:hidden" })}>
          View all businesses
        </Link>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-ink px-6 py-14 text-white sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-32 size-96 rounded-full bg-brand-600/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 left-10 size-80 rounded-full bg-rose-500/20 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-medium text-brand-200">How it works</p>
            <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              From &ldquo;I need a haircut&rdquo; to <span className="font-display font-normal italic">booked</span>, in three taps.
            </h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-3">
              {[
                { title: "Discover", text: "Browse venues by treatment and city. Compare prices, ratings and teams." },
                { title: "Pick a time", text: "Live availability for every professional, in the venue's local time." },
                { title: "Confirm", text: "One tap to book. Manage or cancel anytime from My bookings." },
              ].map(({ title, text }, i) => (
                <li key={title} className="border-t border-white/15 pt-5">
                  <span className="font-mono text-sm text-brand-200">0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-300">{text}</p>
                </li>
              ))}
            </ol>
            <Link href="/businesses" className={buttonClass({ variant: "outline", className: "mt-10 border-transparent" })}>
              Start exploring <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-brand-600">{eyebrow}</p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h2>
    </div>
  );
}

/** Decorative product preview: a business card, a slot picker and a confirmation toast. */
function HeroPreview({ business }: { business: BusinessListItem }) {
  const times = ["10:00", "10:30", "11:15", "12:00", "14:30", "16:00"];
  return (
    <div aria-hidden className="relative mx-auto hidden h-[480px] w-full max-w-md select-none lg:block">
      {/* business card */}
      <div className="absolute left-0 top-0 w-72 rotate-[-4deg] overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-2 shadow-lift">
        <Cover seed={business.slug} category={business.category} image={business.imageUrl} sizes="272px" className="h-36 rounded-[18px]" />
        <div className="p-3">
          <p className="font-semibold tracking-tight">{business.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
            <Star className="size-3 fill-amber-400 text-amber-400" />
            {formatRating(business.rating)} · {business.city} · from {formatPrice(business.minPricePaise)}
          </p>
        </div>
      </div>

      {/* slot picker */}
      <div className="animate-float absolute right-0 top-56 w-72 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-lift">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Tomorrow</p>
          <p className="text-xs text-stone-500">6 times left</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {times.map((t, i) => (
            <span
              key={t}
              className={cn(
                "rounded-xl border py-2 text-center text-xs font-medium",
                i === 1 ? "border-brand-600 bg-brand-600 text-white" : "border-stone-200 text-stone-700",
              )}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* confirmation toast */}
      <div className="animate-float-delayed absolute bottom-2 left-4 flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-lift">
        <span className="grid size-9 place-items-center rounded-full bg-emerald-500">
          <Check className="size-4" strokeWidth={3} />
        </span>
        <div>
          <p className="text-sm font-semibold">You&apos;re booked!</p>
          <p className="flex items-center gap-1 text-xs text-stone-300">
            <CalendarCheck2 className="size-3" /> Tomorrow, 10:30 AM
          </p>
        </div>
      </div>
    </div>
  );
}
