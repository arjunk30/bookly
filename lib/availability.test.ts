import { describe, expect, it } from "vitest";
import { addDaysToDate, computeSlots, dateInTz, dayOfWeek, zonedTime } from "./availability";

const TZ = "Asia/Kolkata"; // UTC+5:30, no daylight saving
const DAY = "2027-01-15"; // a Friday
const hours = { openMinute: 10 * 60, closeMinute: 12 * 60 }; // 10:00–12:00
const longAgo = new Date("2027-01-01T00:00:00Z");

describe("zonedTime / dayOfWeek", () => {
  it("interprets wall-clock time in the business timezone", () => {
    // 10:00 IST is 04:30 UTC
    expect(zonedTime(DAY, 600, TZ).toISOString()).toBe("2027-01-15T04:30:00.000Z");
  });

  it("finds the weekday in the business timezone", () => {
    expect(dayOfWeek(DAY, TZ)).toBe(5);
  });

  it("gets the local calendar date, not the UTC one", () => {
    // 20:00 UTC on the 14th is already 01:30 on the 15th in India
    expect(dateInTz(new Date("2027-01-14T20:00:00Z"), TZ)).toBe("2027-01-15");
  });

  it("adds days across month boundaries", () => {
    expect(addDaysToDate("2027-01-30", 3)).toBe("2027-02-02");
  });
});

describe("computeSlots", () => {
  it("returns nothing when the business is closed", () => {
    const slots = computeSlots({
      date: DAY, timezone: TZ, hours: null, durationMin: 30,
      staffIds: ["a"], busy: [], now: longAgo,
    });
    expect(slots).toEqual([]);
  });

  it("generates slots that fit fully before closing", () => {
    const slots = computeSlots({
      date: DAY, timezone: TZ, hours, durationMin: 60,
      staffIds: ["a"], busy: [], now: longAgo, stepMin: 30,
    });
    // 10:00, 10:30, 11:00 — 11:30 would end at 12:30, after close
    expect(slots.map((s) => s.start)).toEqual([
      "2027-01-15T04:30:00.000Z",
      "2027-01-15T05:00:00.000Z",
      "2027-01-15T05:30:00.000Z",
    ]);
  });

  it("removes a staff member who is busy for any part of the slot", () => {
    const slots = computeSlots({
      date: DAY, timezone: TZ, hours, durationMin: 30,
      staffIds: ["a", "b"], now: longAgo, stepMin: 30,
      // "a" is booked 10:30–11:00 IST
      busy: [{ staffId: "a", start: zonedTime(DAY, 630, TZ), end: zonedTime(DAY, 660, TZ) }],
    });
    const at1030 = slots.find((s) => s.start === "2027-01-15T05:00:00.000Z");
    expect(at1030?.staffIds).toEqual(["b"]);
    // back-to-back bookings are fine: 11:00 starts exactly when "a" is free again
    const at1100 = slots.find((s) => s.start === "2027-01-15T05:30:00.000Z");
    expect(at1100?.staffIds).toEqual(["a", "b"]);
  });

  it("drops a slot entirely when every staff member is busy", () => {
    const slots = computeSlots({
      date: DAY, timezone: TZ, hours, durationMin: 30,
      staffIds: ["a"], now: longAgo, stepMin: 30,
      busy: [{ staffId: "a", start: zonedTime(DAY, 600, TZ), end: zonedTime(DAY, 630, TZ) }],
    });
    expect(slots.map((s) => s.start)).not.toContain("2027-01-15T04:30:00.000Z");
  });

  it("hides slots that start too soon after now", () => {
    const now = zonedTime(DAY, 600, TZ); // it's 10:00 IST
    const slots = computeSlots({
      date: DAY, timezone: TZ, hours, durationMin: 30,
      staffIds: ["a"], busy: [], now, stepMin: 30, minLeadMin: 30,
    });
    // 10:00 is in the past-ish, 10:30 is exactly 30 min away → allowed
    expect(slots[0].start).toBe("2027-01-15T05:00:00.000Z");
  });
});
