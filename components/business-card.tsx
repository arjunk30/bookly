import Link from "next/link";
import { ArrowUpRight, MapPin, Star } from "lucide-react";
import { Cover, CATEGORY_STYLE } from "@/components/category";
import type { BusinessListItem } from "@/lib/data/businesses";
import { CATEGORIES, formatPrice, formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A Server Component: no "use client", so it ships zero JavaScript. */
export function BusinessCard({ business }: { business: BusinessListItem }) {
  const cat = CATEGORIES[business.category];
  const style = CATEGORY_STYLE[business.category];

  return (
    <Link
      href={`/b/${business.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative p-2 pb-0">
        <Cover
          seed={business.slug}
          category={business.category}
          image={business.imageUrl}
          alt={business.name}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          className="h-44 rounded-[18px] transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <span className="absolute left-5 top-5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur">
          <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />
          {formatRating(business.rating)}
          <span className="font-normal text-stone-500">({business.reviewCount})</span>
        </span>
        <span className="absolute right-5 top-5 grid size-8 translate-y-1 place-items-center rounded-full bg-white/90 opacity-0 shadow-sm backdrop-blur transition group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-5 pt-4">
        <span className={cn("w-fit rounded-full px-2 py-0.5 text-[11px] font-medium ring-1", style.tint)}>
          {cat.label}
        </span>
        <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{business.name}</h3>
        <p className="line-clamp-1 text-sm text-stone-500">{business.tagline}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-sm">
          <span className="flex items-center gap-1 text-stone-500">
            <MapPin className="size-3.5" aria-hidden />
            {business.city}
          </span>
          {business.serviceCount > 0 && (
            <span className="text-stone-500">
              from <strong className="font-semibold text-ink">{formatPrice(business.minPricePaise)}</strong>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function BusinessGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-3xl bg-stone-200/60" />
      ))}
    </div>
  );
}
