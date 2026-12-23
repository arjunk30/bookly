/**
 * Proxy (called "middleware" before Next.js 16) runs before matching requests.
 *
 * This is only an OPTIMISTIC check: "is there a session cookie at all?"
 * It's fast (no database) and gives signed-out users an instant redirect.
 * The real check happens in the page/action via getSession(), because a
 * cookie can be expired or forged.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("redirectTo", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(signIn);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*"],
};
