import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarCheck2, Check } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { AUTH_PANEL_IMAGE } from "@/lib/images";
import { getSession, safeRedirect } from "@/lib/session";

type Props = {
  mode: "sign-in" | "sign-up";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Shared split-screen layout for /sign-in and /sign-up. */
export function AuthPage({ mode, searchParams }: Props) {
  const isSignUp = mode === "sign-up";
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-sm lg:py-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          {isSignUp ? (
            <>Create your <span className="font-display font-normal italic">account</span></>
          ) : (
            <>Welcome <span className="font-display font-normal italic">back</span></>
          )}
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          {isSignUp ? "Book appointments and manage them in one place. It takes 30 seconds." : "Sign in to book and manage your appointments."}
        </p>
        <div className="mt-8">
          {/* Reading searchParams + cookies is request-time work → inside Suspense */}
          <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-stone-200/60" />}>
            <FormLoader mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>

      <BrandPanel />
    </div>
  );
}

async function FormLoader({ mode, searchParams }: Props) {
  const params = await searchParams;
  const redirectTo = safeRedirect(typeof params.redirectTo === "string" ? params.redirectTo : null);

  // Already signed in? Skip the form.
  if (await getSession()) redirect(redirectTo);

  return <AuthForm mode={mode} redirectTo={redirectTo} />;
}

function BrandPanel() {
  return (
    <div aria-hidden className="relative hidden min-h-[560px] overflow-hidden rounded-[32px] bg-ink p-10 text-white lg:block">
      <Image src={AUTH_PANEL_IMAGE} alt="" fill sizes="540px" className="object-cover" />
      {/* dark overlay keeps the text readable; the violet glow ties it to the brand */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/90 via-ink/60 to-ink/95" />
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-600/40 blur-3xl" />
      <div className="grain pointer-events-none absolute inset-0 opacity-25" />

      <div className="relative flex h-full flex-col">
        <p className="font-display text-[44px] leading-[1.05]">
          Your next appointment is <span className="italic text-brand-200">twenty seconds</span> away.
        </p>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-300">
          See real open times for every professional, book without a phone call, and manage everything in one place.
        </p>

        <div className="mt-auto space-y-3">
          <div className="animate-float flex items-center gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
            <span className="grid size-10 place-items-center rounded-full bg-emerald-500">
              <Check className="size-5" strokeWidth={3} />
            </span>
            <div>
              <p className="text-sm font-semibold">Booking confirmed</p>
              <p className="flex items-center gap-1 text-xs text-stone-300">
                <CalendarCheck2 className="size-3" /> Sat, 10:30 AM · Glow Studio
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-3 gap-3 text-center text-xs text-stone-300">
            {["Live availability", "Free cancellation", "No double bookings"].map((t) => (
              <li key={t} className="rounded-xl bg-white/5 px-2 py-3 ring-1 ring-white/10">{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
