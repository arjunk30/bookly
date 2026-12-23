import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingWizard, type BookingBusiness } from "@/components/booking/booking-wizard";
import { getBusinessBySlug } from "@/lib/data/businesses";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Book an appointment" };

/**
 * /b/[slug]/book?service=<id>
 *
 * Server Component → loads data → hands a *small, serialisable* object to the
 * Client Component (BookingWizard). Everything passed as props here is sent to
 * the browser, so we pick only the fields the wizard actually needs.
 */
export default function BookPage(props: PageProps<"/b/[slug]/book">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-stone-200/60" />}>
        <BookingLoader {...props} />
      </Suspense>
    </div>
  );
}

async function BookingLoader({ params, searchParams }: PageProps<"/b/[slug]/book">) {
  const [{ slug }, query, session] = await Promise.all([params, searchParams, getSession()]);
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();

  const forClient: BookingBusiness = {
    slug: business.slug,
    name: business.name,
    category: business.category,
    imageUrl: business.imageUrl,
    timezone: business.timezone,
    services: business.services.map(({ id, name, durationMin, pricePaise }) => ({
      id, name, durationMin, pricePaise,
    })),
    staff: business.staff.map(({ id, name, title }) => ({ id, name, title })),
    openDays: business.hours.map((h) => h.dayOfWeek),
  };

  const preselect = typeof query.service === "string" ? query.service : null;

  return (
    <>
      <Link href={`/b/${business.slug}`} className="text-sm text-stone-500 hover:text-ink">
        ← Back to {business.name}
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Book your <span className="font-display font-normal italic">appointment</span>
      </h1>
      <BookingWizard
        business={forClient}
        preselectServiceId={preselect}
        viewer={session ? { name: session.user.name } : null}
      />
    </>
  );
}
