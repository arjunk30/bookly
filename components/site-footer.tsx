import Link from "next/link";
import { Logo } from "@/components/logo";
import { CATEGORIES } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-stone-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-xs space-y-3">
          <Logo />
          <p className="text-sm leading-relaxed text-stone-500">
            Book salons, barbers, spas and clinics near you with live availability. No phone calls, no waiting.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone-500">
            {Object.entries(CATEGORIES).slice(0, 4).map(([value, c]) => (
              <li key={value}>
                <Link href={`/businesses?category=${value}`} className="hover:text-ink">{c.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Account</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone-500">
            <li><Link href="/sign-up" className="hover:text-ink">Create account</Link></li>
            <li><Link href="/sign-in" className="hover:text-ink">Sign in</Link></li>
            <li><Link href="/account/bookings" className="hover:text-ink">My bookings</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-stone-400 sm:flex-row sm:justify-between sm:px-6">
          <p>© Bookly. A portfolio project built with Next.js.</p>
          <p>Demo data only. Businesses are fictional.</p>
        </div>
      </div>
    </footer>
  );
}
