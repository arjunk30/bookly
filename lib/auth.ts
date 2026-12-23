/**
 * Better Auth: server configuration.
 *
 * Better Auth runs *inside* our Next.js app. It:
 *  - hashes passwords (scrypt) and stores them in the `account` table
 *  - creates a `session` row on sign-in and sets an httpOnly cookie
 *  - exposes endpoints like POST /api/auth/sign-in/email (see app/api/auth/[...all]/route.ts)
 *
 * Secrets come from .env.local: BETTER_AUTH_SECRET (signs cookies) and
 * BETTER_AUTH_URL (where the app runs).
 */
import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { accounts, sessions, users, verifications } from "@/lib/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    // Better Auth's model names → our Drizzle tables
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true, // sign the user in right after sign-up
  },

  user: {
    additionalFields: {
      // `input: false` = users can NOT set this themselves at sign-up.
      // Otherwise anyone could sign up as { role: "admin" }.
      role: { type: "string", input: false, defaultValue: "customer", required: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    // Keep a signed copy of the session in a cookie for 5 min so most requests
    // don't need a database lookup.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  // Lets Server Actions set auth cookies. Must be the last plugin.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
