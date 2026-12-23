/**
 * Server-side session helpers. Use these in Server Components, Server Actions
 * and Route Handlers. Never trust the client to tell you who it is.
 */
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Who is making this request? Returns null when signed out.
 *
 * React's `cache()` dedupes calls within ONE request, so the header, the page
 * and an action can all call getSession() and it only runs once.
 * (Not the same as 'use cache', which shares results across requests.
 * You must never share a session across users!)
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** For pages that need a signed-in user: sends everyone else to sign-in, then back here. */
export async function requireUser(returnTo: string) {
  const session = await getSession();
  if (!session) redirect(`/sign-in?redirectTo=${encodeURIComponent(returnTo)}`);
  return session.user;
}

/**
 * Only allow redirects to paths on our own site. Without this, a link like
 * /sign-in?redirectTo=https://evil.com would bounce users to a phishing page.
 */
export function safeRedirect(target: string | undefined | null, fallback = "/") {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return fallback;
  }
  return target;
}
