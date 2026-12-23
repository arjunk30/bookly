import { describe, expect, it } from "vitest";
import { databaseUrl } from "./url";

describe("databaseUrl", () => {
  it("upgrades sslmode=require to verify-full and keeps other params", () => {
    const out = databaseUrl("postgresql://u:p@host.neon.tech/db?sslmode=require&channel_binding=require");
    const url = new URL(out);
    expect(url.searchParams.get("sslmode")).toBe("verify-full");
    expect(url.searchParams.get("channel_binding")).toBe("require");
    expect(url.username).toBe("u");
    expect(url.password).toBe("p");
  });

  it("leaves URLs without sslmode untouched", () => {
    expect(databaseUrl("postgresql://u:p@localhost:5432/db")).toBe("postgresql://u:p@localhost:5432/db");
  });

  it("explains what to do when DATABASE_URL is missing", () => {
    expect(() => databaseUrl("")).toThrow(/DATABASE_URL is not set/);
  });
});
