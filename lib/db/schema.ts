/**
 * Database schema — the single source of truth for Bookly's data.
 *
 * Drizzle reads this file to:
 *  1. generate SQL migrations (`npm run db:generate`)
 *  2. give us fully typed queries (`db.select().from(businesses)` knows every column)
 *
 * Money is stored as integer paise (₹1 = 100 paise) to avoid floating-point bugs.
 * Times of day are stored as "minutes after midnight" (09:30 → 570).
 */
import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// ---------- Enums ----------

export const userRole = pgEnum("user_role", ["customer", "owner", "admin"]);

export const businessCategory = pgEnum("business_category", [
  "salon",
  "barber",
  "spa",
  "nails",
  "clinic",
  "fitness",
]);

export const bookingStatus = pgEnum("booking_status", [
  "pending", // created, waiting for payment (Phase 4)
  "confirmed",
  "cancelled",
  "completed",
]);

// ---------- Users ----------
// Column names match what Better Auth expects, so we can plug auth in (Phase 2)
// without migrating this table.

export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: userRole("role").notNull().default("customer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// ---------- Auth tables (managed by Better Auth, Phase 2) ----------
// Better Auth reads and writes these; we never touch them by hand.
// Column names follow Better Auth's core schema exactly.

/** One row per signed-in browser. The cookie holds `token`. */
export const sessions = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

/**
 * How a user logs in. Email+password → providerId "credential" and a *hashed*
 * password. Google login later → providerId "google". One user can have both.
 */
export const accounts = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"), // a hash, never the real password
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

/** Short-lived codes for email verification / password reset. */
export const verifications = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ---------- Businesses ----------

export const businesses = pgTable(
  "business",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(), // used in URLs: /b/glow-studio
    name: text("name").notNull(),
    category: businessCategory("category").notNull(),
    tagline: text("tagline").notNull(),
    description: text("description").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    // Cover photo URL. Nullable: without one we fall back to generated cover art.
    imageUrl: text("image_url"),
    // Placeholder rating until reviews ship (Phase 5).
    rating: integer("rating_x10").notNull().default(45), // 45 → 4.5★
    reviewCount: integer("review_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("business_city_idx").on(t.city), index("business_category_idx").on(t.category)],
);

// ---------- Services (what a business sells) ----------

export const services = pgTable(
  "service",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    durationMin: integer("duration_min").notNull(),
    pricePaise: integer("price_paise").notNull(),
    active: boolean("active").notNull().default(true),
  },
  (t) => [index("service_business_idx").on(t.businessId)],
);

// ---------- Staff (who performs the service) ----------

export const staff = pgTable(
  "staff",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    title: text("title").notNull(), // "Senior Stylist"
    active: boolean("active").notNull().default(true),
  },
  (t) => [index("staff_business_idx").on(t.businessId)],
);

// ---------- Opening hours (one row per open weekday) ----------
// A missing day means "closed".

export const businessHours = pgTable(
  "business_hours",
  {
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday … 6 = Saturday
    openMinute: integer("open_minute").notNull(), // 600 → 10:00
    closeMinute: integer("close_minute").notNull(), // 1200 → 20:00
  },
  (t) => [primaryKey({ columns: [t.businessId, t.dayOfWeek] })],
);

// ---------- Bookings ----------

export const bookings = pgTable(
  "booking",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id),
    customerId: text("customer_id")
      .notNull()
      .references(() => users.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("pending"),
    pricePaise: integer("price_paise").notNull(), // snapshot: price can change later
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("booking_staff_time_idx").on(t.staffId, t.startsAt),
    index("booking_customer_idx").on(t.customerId),
  ],
);

// ---------- Relations (lets us use db.query.businesses.findFirst({ with: { services: true } })) ----------

export const usersRelations = relations(users, ({ many }) => ({
  businesses: many(businesses),
  bookings: many(bookings),
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  owner: one(users, { fields: [businesses.ownerId], references: [users.id] }),
  services: many(services),
  staff: many(staff),
  hours: many(businessHours),
  bookings: many(bookings),
}));

export const servicesRelations = relations(services, ({ one }) => ({
  business: one(businesses, { fields: [services.businessId], references: [businesses.id] }),
}));

export const staffRelations = relations(staff, ({ one }) => ({
  business: one(businesses, { fields: [staff.businessId], references: [businesses.id] }),
}));

export const businessHoursRelations = relations(businessHours, ({ one }) => ({
  business: one(businesses, { fields: [businessHours.businessId], references: [businesses.id] }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  business: one(businesses, { fields: [bookings.businessId], references: [businesses.id] }),
  service: one(services, { fields: [bookings.serviceId], references: [services.id] }),
  staff: one(staff, { fields: [bookings.staffId], references: [staff.id] }),
  customer: one(users, { fields: [bookings.customerId], references: [users.id] }),
}));

// ---------- Inferred types (use these everywhere instead of hand-written interfaces) ----------

export type User = typeof users.$inferSelect;
export type Business = typeof businesses.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type BusinessHours = typeof businessHours.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type BusinessCategory = (typeof businessCategory.enumValues)[number];
