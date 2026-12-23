import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import { CATEGORY_STYLE, CategoryIcon, Cover } from "@/components/category";
import { OpenStatus } from "@/components/open-status";
import { buttonClass } from "@/components/ui/button";
import { getBusinessBySlug, listBusinessSlugs } from "@/lib/data/businesses";
import {
  CATEGORIES,
  DAY_NAMES,
  formatDuration,
  formatMinute,
  formatPrice,
  formatRating,
} from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * /b/[slug]: one business. `[slug]` is a dynamic segment.
 *
 * generateStaticParams lists the slugs to prerender at build time (ISR).
 * A business created later still works: Next.js serves the static shell and
 * renders the new slug on first visit, then caches it.
 */
export async function generateStaticParams() {
  return listBusinessSlugs();
}

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  return business
    ? { title: business.name, description: business.tagline }
    : { title: "Business not found" };
}

export default function BusinessPage({ params }: PageProps<"/b/[slug]">) {
  return (
    <Suspense fallback={<BusinessSkeleton />}>
      <BusinessDetails params={params} />
    </Suspense>
  );
}

const AVATAR_GRADIENTS = [
  "from-brand-500 to-fuchsia-500",
  "from-amber-400 to-rose-500",
  "from-emerald-400 to-cyan-500",
  "from-sky-500 to-indigo-500",
];

async function BusinessDetails({ params }: Pick<PageProps<"/b/[slug]">, "params">) {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound(); // renders app/not-found.tsx

  const cat = CATEGORIES[business.category];
  const hoursByDay = new Map(business.hours.map((h) => [h.dayOfWeek, h]));
  const minPrice = Math.min(...business.services.map((s) => s.pricePaise));
  const hours = business.hours.map(({ dayOfWeek, openMinute, closeMinute }) => ({ dayOfWeek, openMinute, closeMinute }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-stone-500">
        <Link href="/businesses" className="hover:text-ink">Explore</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link href={`/businesses?category=${business.category}`} className="hover:text-ink">{cat.label}</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate text-ink">{business.name}</span>
      </nav>

      {/* Cover */}
      <Cover
        seed={business.slug}
        category={business.category}
        image={business.imageUrl}
        alt={business.name}
        sizes="(min-width: 1152px) 1104px, 100vw"
        preload
        className="mt-4 h-52 rounded-[28px] sm:h-72"
        iconClassName="size-64 -bottom-12 right-6 text-white/30"
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* Title block */}
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1", CATEGORY_STYLE[business.category].tint)}>
            <CategoryIcon category={business.category} className="size-3.5" />
            {cat.label}
          </span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{business.name}</h1>
          <p className="mt-2 font-display text-2xl italic text-stone-500">{business.tagline}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="flex items-center gap-1.5">
              <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
              <strong className="font-semibold">{formatRating(business.rating)}</strong>
              <span className="text-stone-500">({business.reviewCount} reviews)</span>
            </span>
            <span className="flex items-center gap-1.5 text-stone-600">
              <MapPin className="size-4 text-stone-400" aria-hidden /> {business.address}, {business.city}
            </span>
            <OpenStatus hours={hours} timeZone={business.timezone} />
          </div>

          <p className="mt-6 max-w-2xl leading-relaxed text-stone-600">{business.description}</p>

          {/* Services */}
          <section className="mt-12">
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl font-semibold tracking-tight">Services</h2>
              <span className="text-sm text-stone-500">{business.services.length} available</span>
            </div>
            <ul className="mt-5 space-y-3">
              {business.services.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/b/${business.slug}/book?service=${s.id}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-soft transition hover:border-brand-200 hover:shadow-lift"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold">{s.name}</h3>
                      {s.description && <p className="mt-0.5 text-sm text-stone-500">{s.description}</p>}
                      <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                        <Clock className="size-3" aria-hidden /> {formatDuration(s.durationMin)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <span className="text-lg font-semibold">{formatPrice(s.pricePaise)}</span>
                      <span className={buttonClass({ variant: "outline", size: "sm", className: "group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white" })}>
                        Book
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Team */}
          <section className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight">Meet the team</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {business.staff.map((p, i) => (
                <li key={p.id} className="flex flex-col items-center rounded-2xl border border-stone-200/80 bg-white p-5 text-center shadow-soft">
                  <span className={cn("grid size-14 place-items-center rounded-full bg-gradient-to-br text-lg font-semibold text-white shadow-soft", AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length])}>
                    {p.name.replace("Dr. ", "").charAt(0)}
                  </span>
                  <span className="mt-3 text-sm font-semibold">{p.name}</span>
                  <span className="text-xs text-stone-500">{p.title}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sticky booking card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-lift">
            <p className="text-sm text-stone-500">Services from</p>
            <p className="text-3xl font-semibold tracking-tight">{formatPrice(minPrice)}</p>
            <Link href={`/b/${business.slug}/book`} className={buttonClass({ size: "lg", className: "mt-5 w-full" })}>
              Book an appointment
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-stone-500">
              <ShieldCheck className="size-3.5" aria-hidden /> Free cancellation before your visit
            </p>

            <div className="mt-6 border-t border-stone-100 pt-5">
              <h2 className="text-sm font-semibold">Opening hours</h2>
              <dl className="mt-3 space-y-2 text-sm">
                {/* Monday first, Sunday last */}
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const h = hoursByDay.get(d);
                  return (
                    <div key={d} className="flex justify-between">
                      <dt className="text-stone-500">{DAY_NAMES[d]}</dt>
                      <dd className={h ? "font-medium tabular-nums" : "text-stone-400"}>
                        {h ? `${formatMinute(h.openMinute)} – ${formatMinute(h.closeMinute)}` : "Closed"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BusinessSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-6 sm:px-6">
      <div className="h-4 w-48 rounded-full bg-stone-200" />
      <div className="mt-4 h-72 rounded-[28px] bg-stone-200" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="h-10 w-2/3 rounded-xl bg-stone-200" />
          <div className="h-5 w-1/2 rounded-full bg-stone-200" />
          <div className="h-64 rounded-3xl bg-stone-200" />
        </div>
        <div className="h-96 rounded-3xl bg-stone-200" />
      </div>
    </div>
  );
}
