/**
 * Data access layer (DAL) for public business data.
 *
 * Pages never talk to the database directly — they call these functions.
 * That gives us one place to add caching, auth checks and query tuning.
 *
 * `'use cache'` (Next.js Cache Components) memoises the result across requests.
 * `cacheTag` labels the entry so a Server Action can say "businesses changed,
 * throw this away" with `updateTag('businesses')` (we'll do that in Phase 3).
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookings, businesses, services, type BusinessCategory } from "@/lib/db/schema";

export type BusinessFilters = { category?: BusinessCategory; city?: string };

export async function listBusinesses(filters: BusinessFilters = {}) {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses");

  const where = and(
    filters.category ? eq(businesses.category, filters.category) : undefined,
    filters.city ? eq(businesses.city, filters.city) : undefined,
  );

  // One query: each business plus its cheapest active service and service count.
  return db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      category: businesses.category,
      tagline: businesses.tagline,
      imageUrl: businesses.imageUrl,
      city: businesses.city,
      address: businesses.address,
      rating: businesses.rating,
      reviewCount: businesses.reviewCount,
      minPricePaise: sql<number>`min(${services.pricePaise})`.mapWith(Number),
      serviceCount: sql<number>`count(${services.id})`.mapWith(Number),
    })
    .from(businesses)
    .leftJoin(services, and(eq(services.businessId, businesses.id), eq(services.active, true)))
    .where(where)
    .groupBy(businesses.id)
    .orderBy(sql`${businesses.rating} desc`, asc(businesses.name));
}

export type BusinessListItem = Awaited<ReturnType<typeof listBusinesses>>[number];

export async function listCities() {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses");

  const rows = await db
    .selectDistinct({ city: businesses.city })
    .from(businesses)
    .orderBy(asc(businesses.city));
  return rows.map((r) => r.city);
}

export async function listBusinessSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses");

  return db.select({ slug: businesses.slug }).from(businesses);
}

export async function getBusinessBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses", `business:${slug}`);

  const business = await db.query.businesses.findFirst({
    where: eq(businesses.slug, slug),
    with: {
      services: {
        where: (s, { eq }) => eq(s.active, true),
        orderBy: (s, { asc }) => [asc(s.pricePaise)],
      },
      staff: {
        where: (s, { eq }) => eq(s.active, true),
        orderBy: (s, { asc }) => [asc(s.name)],
      },
      hours: { orderBy: (h, { asc }) => [asc(h.dayOfWeek)] },
    },
  });
  return business ?? null;
}

export type BusinessDetail = NonNullable<Awaited<ReturnType<typeof getBusinessBySlug>>>;

/**
 * Bookings that block time for the given staff between two instants.
 * NOT cached: availability must always be fresh.
 */
export async function getBusyIntervals(staffIds: string[], from: Date, to: Date) {
  if (staffIds.length === 0) return [];
  const rows = await db
    .select({ staffId: bookings.staffId, start: bookings.startsAt, end: bookings.endsAt })
    .from(bookings)
    .where(
      and(
        inArray(bookings.staffId, staffIds),
        ne(bookings.status, "cancelled"),
        lt(bookings.startsAt, to),
        gt(bookings.endsAt, from),
      ),
    );
  return rows;
}
