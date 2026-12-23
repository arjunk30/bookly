import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, Search } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { getSession } from "@/lib/session";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 text-sm sm:flex">
            <Link href="/businesses" className="rounded-full px-3 py-2 text-stone-600 transition hover:bg-stone-100 hover:text-ink">
              Explore
            </Link>
            <Link href="/businesses?category=salon" className="rounded-full px-3 py-2 text-stone-600 transition hover:bg-stone-100 hover:text-ink">
              Salons
            </Link>
            <Link href="/businesses?category=spa" className="rounded-full px-3 py-2 text-stone-600 transition hover:bg-stone-100 hover:text-ink">
              Spas
            </Link>
          </nav>
        </div>

        {/* The logo and nav are static. Only the user part depends on cookies,
            so only it waits; the rest of the header is prerendered. */}
        <div className="flex items-center gap-2">
          {/* Mobile: icon-only Explore so everything fits on a 360px screen */}
          <Link href="/businesses" aria-label="Explore" className={buttonClass({ variant: "ghost", size: "sm", className: "w-9 px-0 sm:hidden" })}>
            <Search className="size-4" aria-hidden />
          </Link>
          <Suspense fallback={<div className="h-9 w-32 animate-pulse rounded-full bg-stone-200/70" />}>
            <UserNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function UserNav() {
  const session = await getSession();

  if (!session) {
    return (
      <>
        <Link href="/sign-in" className={buttonClass({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })}>
          Sign in
        </Link>
        <Link href="/sign-up" className={buttonClass({ variant: "dark", size: "sm" })}>
          Get started
        </Link>
      </>
    );
  }

  const first = session.user.name.split(" ")[0];
  return (
    <>
      <Link href="/account/bookings" aria-label="My bookings" className={buttonClass({ variant: "ghost", size: "sm", className: "w-9 px-0 sm:w-auto sm:px-4" })}>
        <CalendarDays className="size-4 sm:hidden" aria-hidden />
        <span className="hidden sm:inline">My bookings</span>
      </Link>
      <span
        className="hidden size-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-sm font-semibold text-white md:grid"
        title={`${session.user.name} (${session.user.email})`}
        aria-label={`Signed in as ${first}`}
      >
        {first.charAt(0).toUpperCase()}
      </span>
      <SignOutButton />
    </>
  );
}
