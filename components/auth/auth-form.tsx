"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

/**
 * One form for both sign-in and sign-up. It calls Better Auth's browser client,
 * which POSTs to /api/auth/sign-in/email (or sign-up). On success Better Auth
 * sets the session cookie, and we navigate to where the user was going.
 */
export function AuthForm({ mode, redirectTo }: { mode: Mode; redirectTo: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const { error } = isSignUp
      ? await authClient.signUp.email({ name: String(form.get("name")), email, password })
      : await authClient.signIn.email({ email, password });

    if (error) {
      setError(error.message ?? "Something went wrong. Please try again.");
      setPending(false);
      return;
    }
    router.push(redirectTo);
    router.refresh(); // re-render server components (e.g. the header) with the new session
  }

  const otherHref = `/${isSignUp ? "sign-in" : "sign-up"}?redirectTo=${encodeURIComponent(redirectTo)}`;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {isSignUp && (
        <Field label="Your name" name="name" type="text" autoComplete="name" />
      )}
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        minLength={8}
        hint={isSignUp ? "At least 8 characters" : undefined}
      />

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={buttonClass({ size: "lg", className: "w-full" })}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-stone-500">
        {isSignUp ? "Already have an account? " : "New to Bookly? "}
        <Link href={otherHref} className="font-medium text-brand-700 hover:underline">
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        required
        {...input}
        className="mt-1.5 h-12 w-full rounded-2xl border border-stone-200 bg-white px-4 text-sm shadow-soft outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
      />
      {hint && <span className="mt-1.5 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}
