/**
 * Fills the database with demo data. Run with `npm run db:seed`.
 * It WIPES existing data first — development only.
 *
 * (We don't import lib/db here: that file is `server-only`, meant for Next.js.)
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { addDays } from "date-fns";
import * as schema from "../lib/db/schema";
import { databaseUrl } from "../lib/db/url";
import { dateInTz, zonedTime } from "../lib/availability";
import { unsplash } from "../lib/images";

const { users, businesses, services, staff, businessHours, bookings } = schema;

type SeedBusiness = {
  slug: string;
  name: string;
  category: schema.BusinessCategory;
  tagline: string;
  /** Unsplash photo id for the cover */
  photo: string;
  description: string;
  city: string;
  address: string;
  rating: number;
  reviewCount: number;
  /** [dayOfWeek, open "HH:MM", close "HH:MM"] — missing days are closed */
  hours: [number, string, string][];
  staff: [name: string, title: string][];
  services: [name: string, durationMin: number, priceRupees: number, description?: string][];
};

const weekdays = (open: string, close: string, days = [1, 2, 3, 4, 5, 6]) =>
  days.map((d) => [d, open, close] as [number, string, string]);

const DATA: SeedBusiness[] = [
  {
    slug: "sharp-and-co-barbers",
    photo: "1585747860715-2ba37e788b70",
    name: "Sharp & Co. Barbers",
    category: "barber",
    tagline: "Classic cuts, modern fades",
    description:
      "A neighbourhood barbershop with hot-towel shaves, precision fades and zero waiting when you book ahead.",
    city: "Bengaluru",
    address: "12th Main, Indiranagar",
    rating: 48,
    reviewCount: 312,
    hours: weekdays("10:00", "20:00", [0, 1, 2, 3, 4, 5, 6]),
    staff: [["Arjun", "Master Barber"], ["Imran", "Barber"], ["Kiran", "Junior Barber"]],
    services: [
      ["Haircut", 30, 300, "Consultation, cut and style"],
      ["Beard Trim", 15, 150, "Shape-up with clippers and razor"],
      ["Hair Colour", 90, 1200, "Full colour with ammonia-free dye"],
      ["Hot Towel Shave", 30, 400],
    ],
  },
  {
    slug: "glow-studio",
    photo: "1562322140-8baeececf3df",
    name: "Glow Studio",
    category: "salon",
    tagline: "Hair, skin and everything in between",
    description:
      "Full-service unisex salon known for balayage, keratin treatments and bridal packages.",
    city: "Mumbai",
    address: "Linking Road, Bandra West",
    rating: 46,
    reviewCount: 528,
    hours: weekdays("11:00", "21:00"),
    staff: [["Meera", "Creative Director"], ["Sana", "Senior Stylist"], ["Rohit", "Stylist"]],
    services: [
      ["Women's Haircut", 45, 800],
      ["Men's Haircut", 30, 500],
      ["Keratin Treatment", 120, 4500, "Frizz-free hair for up to 4 months"],
      ["Balayage", 150, 6500],
      ["Blow Dry", 30, 600],
    ],
  },
  {
    slug: "still-water-spa",
    photo: "1560750588-73207b1ef5b8",
    name: "Still Water Spa",
    category: "spa",
    tagline: "An hour of quiet in a busy city",
    description: "Balinese and Swedish massages, aromatherapy and couples' rooms.",
    city: "Pune",
    address: "Koregaon Park Lane 6",
    rating: 49,
    reviewCount: 201,
    hours: weekdays("09:00", "21:00", [0, 1, 2, 3, 4, 5, 6]),
    staff: [["Lakshmi", "Lead Therapist"], ["Nisha", "Therapist"]],
    services: [
      ["Swedish Massage", 60, 2200],
      ["Deep Tissue Massage", 90, 3200],
      ["Aromatherapy", 60, 2500],
      ["Foot Reflexology", 30, 900],
    ],
  },
  {
    slug: "polish-nail-bar",
    photo: "1604654894610-df63bc536371",
    name: "Polish Nail Bar",
    category: "nails",
    tagline: "Gel, art and the perfect French tip",
    description: "Hygienic nail studio with single-use tools and 200+ gel shades.",
    city: "Delhi",
    address: "Khan Market, Middle Lane",
    rating: 47,
    reviewCount: 164,
    hours: weekdays("11:00", "20:00"),
    staff: [["Ananya", "Nail Artist"], ["Pooja", "Nail Technician"]],
    services: [
      ["Classic Manicure", 30, 600],
      ["Gel Manicure", 45, 1200],
      ["Nail Art (per set)", 60, 1800],
      ["Spa Pedicure", 45, 1000],
    ],
  },
  {
    slug: "smile-dental-care",
    photo: "1629909613654-28e377c37b09",
    name: "Smile Dental Care",
    category: "clinic",
    tagline: "Gentle dentistry, on time",
    description: "Check-ups, cleaning and whitening by experienced dentists.",
    city: "Bengaluru",
    address: "HSR Layout Sector 2",
    rating: 45,
    reviewCount: 98,
    hours: weekdays("09:30", "18:30", [1, 2, 3, 4, 5]),
    staff: [["Dr. Rao", "Dentist"], ["Dr. Fernandes", "Orthodontist"]],
    services: [
      ["Check-up & Consultation", 30, 500],
      ["Teeth Cleaning", 45, 1500],
      ["Teeth Whitening", 60, 6000],
    ],
  },
  {
    slug: "ironclad-pt",
    photo: "1534438327276-14e5300c3a48",
    name: "Ironclad Personal Training",
    category: "fitness",
    tagline: "1-on-1 coaching that fits your calendar",
    description: "Strength, mobility and fat-loss programs with certified coaches.",
    city: "Mumbai",
    address: "Powai, Hiranandani Gardens",
    rating: 48,
    reviewCount: 77,
    hours: weekdays("06:00", "22:00", [0, 1, 2, 3, 4, 5, 6]),
    staff: [["Vikram", "Head Coach"], ["Aisha", "Strength Coach"], ["Dev", "Mobility Coach"]],
    services: [
      ["Personal Training Session", 60, 1500],
      ["Fitness Assessment", 45, 800],
      ["Mobility Session", 45, 1000],
    ],
  },
  {
    slug: "the-mane-room",
    photo: "1521590832167-7bcbfaa6381f",
    name: "The Mane Room",
    category: "salon",
    tagline: "Curly hair specialists",
    description: "Curl-friendly cuts, deep conditioning and colour for every texture.",
    city: "Delhi",
    address: "Hauz Khas Village",
    rating: 47,
    reviewCount: 143,
    hours: weekdays("10:30", "19:30", [2, 3, 4, 5, 6, 0]),
    staff: [["Tara", "Curl Specialist"], ["Zoya", "Colourist"]],
    services: [
      ["Curly Cut", 60, 1400],
      ["Deep Conditioning", 45, 900],
      ["Global Colour", 120, 3800],
    ],
  },
  {
    slug: "fade-factory",
    photo: "1599351431202-1e0f0137899a",
    name: "Fade Factory",
    category: "barber",
    tagline: "Skin fades in 30 minutes flat",
    description: "Fast, sharp and affordable. Walk-ins welcome but bookings skip the queue.",
    city: "Pune",
    address: "FC Road, Shivajinagar",
    rating: 44,
    reviewCount: 256,
    hours: weekdays("09:00", "21:00", [0, 1, 2, 3, 4, 5, 6]),
    staff: [["Sameer", "Barber"], ["Rahul", "Barber"]],
    services: [
      ["Skin Fade", 30, 350],
      ["Haircut + Beard", 45, 450],
      ["Kids Haircut", 20, 200],
    ],
  },
];

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

async function main() {
  const pool = new Pool({ connectionString: databaseUrl() });
  const db = drizzle(pool, { schema });

  console.log("Wiping existing data…");
  await db.delete(bookings);
  await db.delete(businessHours);
  await db.delete(services);
  await db.delete(staff);
  await db.delete(businesses);
  await db.delete(users);

  const [customer] = await db
    .insert(users)
    .values({ id: "demo-customer", name: "Demo Customer", email: "customer@bookly.dev" })
    .returning();

  for (const [i, b] of DATA.entries()) {
    const [owner] = await db
      .insert(users)
      .values({
        id: `demo-owner-${i + 1}`,
        name: `${b.name} Owner`,
        email: `owner${i + 1}@bookly.dev`,
        role: "owner",
      })
      .returning();

    const [biz] = await db
      .insert(businesses)
      .values({
        ownerId: owner.id,
        slug: b.slug,
        name: b.name,
        category: b.category,
        tagline: b.tagline,
        imageUrl: unsplash(b.photo),
        description: b.description,
        city: b.city,
        address: b.address,
        rating: b.rating,
        reviewCount: b.reviewCount,
      })
      .returning();

    await db.insert(businessHours).values(
      b.hours.map(([dayOfWeek, open, close]) => ({
        businessId: biz.id,
        dayOfWeek,
        openMinute: toMinutes(open),
        closeMinute: toMinutes(close),
      })),
    );

    const staffRows = await db
      .insert(staff)
      .values(b.staff.map(([name, title]) => ({ businessId: biz.id, name, title })))
      .returning();

    const serviceRows = await db
      .insert(services)
      .values(
        b.services.map(([name, durationMin, rupees, description]) => ({
          businessId: biz.id,
          name,
          durationMin,
          pricePaise: rupees * 100,
          description,
        })),
      )
      .returning();

    // A few bookings tomorrow so the slot picker shows some taken times.
    const tomorrow = dateInTz(addDays(new Date(), 1), "Asia/Kolkata");
    const open = toMinutes(b.hours[0][1]);
    const svc = serviceRows[0];
    await db.insert(bookings).values(
      [0, 60, 120].map((offset, k) => {
        const startsAt = zonedTime(tomorrow, open + offset, "Asia/Kolkata");
        return {
          businessId: biz.id,
          serviceId: svc.id,
          staffId: staffRows[k % staffRows.length].id,
          customerId: customer.id,
          startsAt,
          endsAt: new Date(startsAt.getTime() + svc.durationMin * 60_000),
          status: "confirmed" as const,
          pricePaise: svc.pricePaise,
        };
      }),
    );

    console.log(`  ✓ ${b.name}`);
  }

  await pool.end();
  console.log(`Seeded ${DATA.length} businesses.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
