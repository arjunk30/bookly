/**
 * Better Auth: browser client. Used by Client Components to sign in/up/out.
 * It calls our own /api/auth/* endpoints (same origin, so no config needed).
 */
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth"; // type-only: no server code reaches the browser

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()], // so TypeScript knows about `user.role`
});
