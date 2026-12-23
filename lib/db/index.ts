/**
 * Database client.
 *
 * `server-only` makes the build fail if a Client Component ever imports this
 * file, so the connection string can never leak to the browser.
 */
import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { databaseUrl } from "./url";

// In development Next.js re-runs modules on every hot reload; reuse one pool
// instead of opening a new set of connections each time.
const globalForDb = globalThis as unknown as { pool?: Pool };

const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: databaseUrl(), // throws a helpful error if DATABASE_URL is missing
    max: 5,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
