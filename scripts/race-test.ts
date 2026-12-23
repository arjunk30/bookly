/**
 * Proves the database prevents double bookings under real concurrency.
 * Run with `npm run test:race`.
 *
 * Fires N inserts for the SAME staff member and the SAME time at once, on
 * separate connections. Exactly one must succeed; the rest must fail with
 * Postgres error 23P01 (exclusion_violation). Cleans up after itself.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { Pool } from "pg";
import { databaseUrl } from "../lib/db/url";

const ATTEMPTS = 10;

async function main() {
  const pool = new Pool({ connectionString: databaseUrl(), max: ATTEMPTS });

  // Any staff member + service from the same business, and a customer.
  const { rows: [pick] } = await pool.query(`
    SELECT st.business_id, st.id AS staff_id, sv.id AS service_id, sv.price_paise,
           (SELECT id FROM "user" LIMIT 1) AS customer_id
    FROM staff st JOIN service sv ON sv.business_id = st.business_id
    LIMIT 1`);
  if (!pick?.customer_id) throw new Error("No data: run `npm run db:seed` first.");

  // A time far in the future so we never collide with real/demo bookings.
  const startsAt = new Date(Date.UTC(2099, 0, 1, 10, 0));
  const endsAt = new Date(startsAt.getTime() + 30 * 60_000);

  const insert = () =>
    pool.query(
      `INSERT INTO booking (business_id, service_id, staff_id, customer_id, starts_at, ends_at, status, price_paise)
       VALUES ($1, $2, $3, $4, $5, $6, 'confirmed', $7) RETURNING id`,
      [pick.business_id, pick.service_id, pick.staff_id, pick.customer_id, startsAt, endsAt, pick.price_paise],
    );

  try {
    const results = await Promise.allSettled(Array.from({ length: ATTEMPTS }, insert));
    const won = results.filter((r) => r.status === "fulfilled").length;
    const blocked = results.filter(
      (r) => r.status === "rejected" && (r.reason as { code?: string }).code === "23P01",
    ).length;
    const other = ATTEMPTS - won - blocked;

    console.log(`${ATTEMPTS} simultaneous bookings for the same staff + time:`);
    console.log(`  ✓ succeeded:                 ${won}`);
    console.log(`  ✗ blocked by the database:   ${blocked}`);
    if (other) console.log(`  ? other errors:              ${other}`);

    // Back-to-back (10:30–11:00) must still be allowed: the range end is exclusive.
    const next = await pool.query(
      `INSERT INTO booking (business_id, service_id, staff_id, customer_id, starts_at, ends_at, status, price_paise)
       VALUES ($1, $2, $3, $4, $5, $6, 'confirmed', $7) RETURNING id`,
      [pick.business_id, pick.service_id, pick.staff_id, pick.customer_id, endsAt,
       new Date(endsAt.getTime() + 30 * 60_000), pick.price_paise],
    );
    console.log(`  ✓ back-to-back slot allowed: ${next.rowCount === 1 ? "yes" : "NO"}`);

    const passed = won === 1 && blocked === ATTEMPTS - 1 && next.rowCount === 1;
    console.log(passed ? "\nPASS: no double booking possible." : "\nFAIL");
    process.exitCode = passed ? 0 : 1;
  } finally {
    await pool.query(`DELETE FROM booking WHERE staff_id = $1 AND starts_at >= $2`, [pick.staff_id, startsAt]);
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
