/**
 * Catch-all Route Handler: every request to /api/auth/* (sign-up, sign-in,
 * sign-out, get-session…) is handed to Better Auth.
 *
 * `[...all]` is a catch-all segment: it matches /api/auth/anything/at/all.
 */
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
