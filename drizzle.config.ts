import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";
import { databaseUrl } from "./lib/db/url";

// Next.js loads .env.local automatically, but drizzle-kit runs outside Next.
config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle", // generated SQL migrations live here (commit them!)
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl() },
  strict: true,
});
