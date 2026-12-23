import { describe, expect, it } from "vitest";
import { googleCalendar } from "../src/lib/calendar.js";

const event = { title: "Trip to Goa", location: "Goa", notes: ["Beach & fort"] };
const read = (link: string) => new URL(link).searchParams;

describe("Google Calendar link", () => {
  it("covers the last day of a trip, also over a month end", () => {
    const params = read(googleCalendar({ ...event, when: { from: "2026-12-30", to: "2026-12-31" } }));
    expect(params.get("dates")).toBe("20261230/20270101");
    expect(params.get("text")).toBe("Trip to Goa");
    expect(params.get("details")).toBe("Beach & fort");
  });
  it("uses Indian time, also past midnight", () => {
    const params = read(googleCalendar({ ...event, when: { date: "2026-12-31", start: 545, end: 1450 } }));
    expect(params.get("dates")).toBe("20261231T090500/20270101T001000");
    expect(params.get("ctz")).toBe("Asia/Kolkata");
  });
  it("stays short enough to open for a long trip in Hindi", () => {
    const notes = ["https://trips.example/trips/1", ...Array.from({ length: 200 }, (_, n) => `दिन ${n} की जगह`)];
    const link = googleCalendar({ ...event, notes, when: { from: "2026-12-01", to: "2026-12-30" } });
    expect(link.length).toBeLessThan(4500);
    expect(read(link).get("details")).toMatch(/^https:\/\/trips\.example\/trips\/1\n[^]*\n…$/);
  });
});
