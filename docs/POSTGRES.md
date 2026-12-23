# Postgres for beginners, using Bookly's own data

Practise on the real Bookly database. Nothing here can break the app permanently:
if you mess up the data, run `npm run db:seed` and everything is back to the demo state.

---

## 1. The words you need

| Word | Meaning | Bookly example |
|---|---|---|
| **Table** | A spreadsheet-like list of one kind of thing | `business` |
| **Row** | One item in the table | Glow Studio |
| **Column** | One piece of info every row has | `city` |
| **Primary key** | A column that uniquely identifies each row | `business.id` |
| **Foreign key** | A column pointing at another table's primary key | `service.business_id` → `business.id` |
| **Schema** | A folder that groups tables | `public` (ours), `neon_auth` (Neon's) |
| **SQL** | The language you use to talk to the database | `SELECT * FROM business;` |
| **Query** | One SQL command | |
| **Migration** | A saved SQL file that changes table structure | `drizzle/0000_init.sql` |
| **Index** | A lookup shortcut that makes searches fast (like a book's index) | `business_city_idx` |
| **Enum** | A column limited to a fixed list of values | `status`: pending / confirmed / cancelled / completed |

---

## 2. Bookly's 6 tables

```
user ──owns──► business ──has──► service
  │               │  └────has──► staff
  │               └──────has──► business_hours
  │
  └──makes──► booking ◄── points at business, service, staff
```

| Table | One row = | Important columns |
|---|---|---|
| `user` | a person (customer or business owner) | `name`, `email` (unique), `role` |
| `business` | a salon / spa / clinic… | `slug` (used in URLs), `category`, `city`, `owner_id` → user |
| `service` | something a business sells | `name`, `duration_min`, `price_paise`, `business_id` → business |
| `staff` | someone who does the work | `name`, `title`, `business_id` → business |
| `business_hours` | opening hours for **one weekday** | `day_of_week` (0 = Sun … 6 = Sat), `open_minute`, `close_minute` |
| `booking` | one appointment | `starts_at`, `ends_at`, `status`, plus links to business, service, staff, customer |

**Phase 2 added 3 login tables (9 in `public` now).** Better Auth manages these:

| Table | One row = |
|---|---|
| `session` | one signed-in browser (the cookie holds its `token`) |
| `account` | one way to log in. `provider_id = 'credential'` means email + password, with the password stored as a **hash** |
| `verification` | a short-lived code (email verification / password reset, later) |

Try: `SELECT u.name, s.created_at, s.expires_at FROM session s JOIN "user" u ON u.id = s.user_id;`
to see who is signed in right now.

Two storage tricks to know:
- **Money is in paise** (`30000` = ₹300). Whole numbers avoid rounding bugs like `0.1 + 0.2 = 0.30000000000000004`.
- **Times of day are minutes after midnight** (`660` = 11:00, `1260` = 21:00). Easy to compare and add.

**Other tables you'll see (not ours):**
- `neon_auth.*` (9 tables): Neon's built-in login system. Empty and unused for now.
- `drizzle.__drizzle_migrations`: Drizzle's record of which migrations have already run.

---

## 3. Where to type SQL

**Option A: Neon SQL Editor (easiest).**
Open https://console.neon.tech/app/projects/hidden-scene-55749103 → **SQL Editor** in the left menu. Type a query and press **Run**.

**Option B: Drizzle Studio (no SQL, clickable tables).**
Run `npm run db:studio` in the `bookly` folder and open the link it prints. Good for browsing and editing rows like a spreadsheet.

---

## 4. Practice, from easy to harder

Try each one yourself first, then check the explanation.

### Level 1: reading a table
```sql
SELECT * FROM business;
```
`SELECT` = "give me", `*` = "all columns", `FROM business` = "from this table".

### Level 2: pick columns and filter rows
```sql
SELECT name, city FROM business WHERE city = 'Mumbai';
```
`WHERE` keeps only rows that match. Text goes in **single quotes**.

### Level 3: sort, limit and calculate
```sql
SELECT name, price_paise / 100 AS price_rupees
FROM service
ORDER BY price_paise DESC
LIMIT 5;
```
The 5 most expensive services. `AS` renames a column in the result, `DESC` means biggest first.

### Level 4: count and group
```sql
SELECT city, COUNT(*) AS businesses
FROM business
GROUP BY city
ORDER BY businesses DESC;
```
`GROUP BY` squashes rows with the same city into one row, and `COUNT(*)` counts how many were squashed.

### Level 5: JOIN, combining two tables
```sql
SELECT b.name AS business, s.name AS service, s.price_paise / 100 AS rupees
FROM service s
JOIN business b ON b.id = s.business_id
WHERE b.slug = 'glow-studio';
```
`service` only stores `business_id` (a code). `JOIN ... ON` matches each service to its business so we can show the business **name**. `s` and `b` are short nicknames for the tables.

### Level 6: JOIN many tables (this is what a "My bookings" page needs)
```sql
SELECT b.name  AS business,
       st.name AS staff,
       sv.name AS service,
       to_char(bk.starts_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon HH24:MI') AS starts_ist,
       bk.status
FROM booking bk
JOIN business b ON b.id  = bk.business_id
JOIN staff   st ON st.id = bk.staff_id
JOIN service sv ON sv.id = bk.service_id
ORDER BY bk.starts_at
LIMIT 10;
```
Times are stored in UTC. `AT TIME ZONE 'Asia/Kolkata'` shows them in Indian time.

### Level 7: the "from ₹___" price on each business card
```sql
SELECT b.name, MIN(s.price_paise) / 100 AS from_rupees
FROM business b
JOIN service s ON s.business_id = b.id
GROUP BY b.name
ORDER BY from_rupees;
```
This is basically what `listBusinesses()` in `lib/data/businesses.ts` asks for. Compare the two!

### Level 8: LEFT JOIN, keeping rows with no match
```sql
SELECT b.name, COUNT(bk.id) AS bookings
FROM business b
LEFT JOIN booking bk ON bk.business_id = b.id
GROUP BY b.name
ORDER BY bookings DESC;
```
A normal `JOIN` drops businesses with zero bookings. `LEFT JOIN` keeps every business and shows 0.

---

## 5. Changing data (careful!)

```sql
-- Change a price
UPDATE service SET price_paise = 35000 WHERE name = 'Haircut';

-- Add a staff member to Glow Studio
INSERT INTO staff (business_id, name, title)
SELECT id, 'Priya', 'Stylist' FROM business WHERE slug = 'glow-studio';

-- Cancel one booking (we never really delete bookings; we change the status)
UPDATE booking SET status = 'cancelled'
WHERE id = (SELECT id FROM booking ORDER BY starts_at LIMIT 1);
```

⚠️ **Always write the `WHERE` before running `UPDATE` or `DELETE`.** `UPDATE service SET price_paise = 0;` without a `WHERE` makes *every* service free.

Don't see your change on the website? The app caches business data for up to an hour (the `'use cache'` + `cacheLife("hours")` in `lib/data/businesses.ts`). Stop and restart `npm run dev` to clear it. In Phase 3, Server Actions will clear the cache automatically when an owner edits something.

**Undo everything:** `npm run db:seed`

---

## 6. The database protects itself

Try these. Postgres will **refuse**, and that's a good thing:

```sql
-- A service for a business that doesn't exist → foreign key error
INSERT INTO service (business_id, name, duration_min, price_paise)
VALUES ('00000000-0000-0000-0000-000000000000', 'Ghost cut', 30, 100);

-- A status that isn't in the enum → invalid input error
UPDATE booking SET status = 'maybe' WHERE false;

-- Two users with the same email → unique constraint error
INSERT INTO "user" (id, name, email) VALUES ('x', 'Copy', 'customer@bookly.dev');
```
(`"user"` needs double quotes because `user` is also a reserved word in SQL.)

These rules live in the database, so even buggy app code can't create bad data. In Phase 2 we'll add one more rule: **no two bookings for the same staff member at overlapping times.**

---

## 7. How Drizzle code maps to SQL

| Drizzle (TypeScript, in our code) | SQL it sends |
|---|---|
| `db.select().from(businesses)` | `SELECT * FROM business` |
| `.where(eq(businesses.city, "Mumbai"))` | `WHERE city = 'Mumbai'` |
| `.orderBy(asc(businesses.name))` | `ORDER BY name ASC` |
| `.leftJoin(services, eq(services.businessId, businesses.id))` | `LEFT JOIN service ON service.business_id = business.id` |
| `db.insert(staff).values({...})` | `INSERT INTO staff (...) VALUES (...)` |

Drizzle is just a typed way of writing SQL. Once you know SQL, you can read any Drizzle query.
