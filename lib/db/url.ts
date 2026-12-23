/**
 * Returns DATABASE_URL ready for the `pg` driver.
 *
 * Neon's connection strings use `sslmode=require`. Today `pg` already treats
 * that as `verify-full` (encrypted + certificate checked), but it prints a
 * SECURITY WARNING because a future version will weaken what `require` means.
 * Saying `verify-full` explicitly keeps today's strict behaviour and silences
 * the warning.
 *
 * We fix it here rather than in .env.local because Neon manages that line
 * (`neon env pull` would put `require` back).
 *
 * No "server-only" import: drizzle.config.ts and scripts/ use this too.
 */
export function databaseUrl(raw: string | undefined = process.env.DATABASE_URL): string {
  if (!raw) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  }
  const url = new URL(raw);
  const mode = url.searchParams.get("sslmode");
  if (mode === "require" || mode === "prefer" || mode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}
