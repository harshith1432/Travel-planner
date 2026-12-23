import { describe, expect, it, vi } from "vitest";

vi.mock("../server/db.js", () => ({ prisma: { destination: { findUnique: async () => null } }, toJson: JSON.stringify, fromJson: (v: string) => JSON.parse(v) }));
vi.mock("../server/places/wikidata.js", () => ({ lookupOnWikidata: async () => null }));

import { weekdayOf } from "../shared/dates.js";
import { CURATED_DESTINATIONS } from "../server/places/curated.js";
import { findCurated } from "../server/places/index.js";
import { computeCosts, stayFor } from "../server/planning/cost.js";
import { checkFeasibility } from "../server/planning/feasibility.js";
import { haversineKm, parseOpeningHours } from "../server/planning/geo.js";
import { costsFor, generateAllPlans, type PlanningInputs } from "../server/planning/index.js";
import { DEFAULT_COMFORT } from "../server/planning/types.js";
import { checkPlan } from "../server/planning/validate.js";
import { matchFeed } from "../server/trips/alerts.js";

const request = (changes: Partial<PlanningInputs> = {}): PlanningInputs => ({
  currentLocation: "Delhi", destination: "Jaipur", budget: 20000, durationDays: 3, startDate: "2027-01-08", travelersCount: 2, roomsCount: 1, hasStay: false,
  travelStyle: "Balanced", hotelPreference: "No Preference", interests: [], pace: "Moderate", wakeTimePreference: "Standard", arrivalMinute: null, departureMinute: null,
  mustSee: [], niceToSee: [], safetyFlag: false, indoorOutdoorTolerance: "No Preference", comfort: DEFAULT_COMFORT, ...changes,
});

function problems(inputs: PlanningInputs, result: Awaited<ReturnType<typeof generateAllPlans>>) {
  const places = new Map(result.destination!.places.map((p) => [p.id, p]));
  return result.plans.flatMap((plan) =>
    checkPlan({
      days: plan.dayByDay, comfort: inputs.comfort, arrivalMinute: inputs.arrivalMinute, departureMinute: inputs.departureMinute, center: result.destination,
      closedDays: (id) => places.get(id)?.closedDays ?? [], manySteps: (id) => places.get(id)?.manySteps ?? null, costs: null, mustSee: inputs.mustSee,
    }).filter((issue) => issue.level === "problem").map((issue) => ({ plan: plan.planType, ...issue }))
  );
}

describe("built-in places", () => {
  it("have unique ids, sane positions and readable hours", () => {
    const all = CURATED_DESTINATIONS.flatMap((d) => d.places.map((p) => ({ d, p })));
    expect(new Set(all.map(({ p }) => p.id)).size).toBe(all.length);
    for (const { d, p } of all) {
      expect(haversineKm(d, p), p.name).toBeLessThan(75);
      if (p.openingHours) expect(parseOpeningHours(p.openingHours), p.name).not.toBeNull();
      if (p.feeStatus === "published") expect(p.feeUrl, p.name).toMatch(/^https:/);
    }
  });

  it("are matched by whole words", () => {
    expect(findCurated("North Goa, India")?.name).toBe("Goa");
    expect(findCurated("Goalpara")).toBeNull();
    expect(findCurated("Mysore")?.key).toBe("mysuru");
  });
});

describe("plans", () => {
  // 15 destinations with 5 different requests each, and 5 plans per request.
  const variations: Partial<PlanningInputs>[] = [
    {},
    { durationDays: 1, pace: "Packed", startDate: "2027-01-08" },
    { durationDays: 5, wakeTimePreference: "Late", safetyFlag: true, startDate: "2027-03-01" },
    { arrivalMinute: 14 * 60 + 30, departureMinute: 2 * 1440 + 16 * 60, comfort: { ...DEFAULT_COMFORT, maxWalkMeters: 500, avoidStairs: true, restAfterLunch: true, breakEveryMinutes: 120 } },
    { startDate: null, wakeTimePreference: "Early", pace: "Relaxed", travelersCount: 6, roomsCount: 3 },
  ];
  for (const { name } of CURATED_DESTINATIONS) {
    it(`for ${name} break no rule and stay in the right place`, async () => {
      for (const changes of variations) {
        const inputs = request({ destination: name, ...changes });
        const result = await generateAllPlans(inputs);
        expect(result.plans).toHaveLength(5);
        expect(problems(inputs, result)).toEqual([]);
        for (const plan of result.plans) {
          expect(plan.dayByDay).toHaveLength(inputs.durationDays);
          const visited = plan.dayByDay.flatMap((d) => d.activities).flatMap((a) => (a.placeId ? [a.placeId] : []));
          expect(new Set(visited).size).toBe(visited.length);
          for (const id of visited) expect(result.destination!.places.some((p) => p.id === id)).toBe(true);
        }
      }
    });
  }

  it("starts sightseeing after a train that arrives on day 2", async () => {
    const inputs = request({ arrivalMinute: 1440 + 9 * 60 });
    const { plans } = await generateAllPlans(inputs);
    for (const plan of plans) {
      expect(plan.dayByDay[0].activities).toEqual([]);
      expect(plan.dayByDay[1].activities[0].startMinutes).toBeGreaterThanOrEqual(10 * 60);
    }
  });

  it("never visits the Taj Mahal on a Friday", async () => {
    const { plans } = await generateAllPlans(request({ destination: "Agra", startDate: "2027-01-08", mustSee: ["Taj Mahal"], durationDays: 2 }));
    expect(weekdayOf("2027-01-08")).toBe(5);
    for (const plan of plans) {
      const day = plan.dayByDay.find((d) => d.activities.some((a) => a.placeId === "agr-taj"));
      expect(day?.date).toBe("2027-01-09");
    }
  });

  it("returns nothing for a destination it does not know", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await generateAllPlans(request({ destination: "Atlantis" }))).plans).toEqual([]);
  });
});

describe("costs", () => {
  const activities = [
    { type: "Sightseeing" as const, cost: 100, placeId: "a", isUserAdded: false, transportFromPrevious: { mode: "Cab" as const, distanceKm: 5, estMinutes: 20, estCost: 200 } },
    { type: "Sightseeing" as const, cost: null, placeId: "b", isUserAdded: false, transportFromPrevious: null },
  ];
  const base = { activities, rooms: 1, days: 3, stay: stayFor("budget"), travelStyle: "Balanced", budget: 10000, legs: [], distanceKm: 250, publishedPlaceIds: new Set<string>() };

  it("add up to the total and grow with the number of people", () => {
    const one = computeCosts({ ...base, travelers: 1 });
    const six = computeCosts({ ...base, travelers: 6, rooms: 3 });
    for (const summary of [one, six]) {
      expect(summary.lines.reduce((s, l) => s + l.low, 0)).toBe(summary.low);
      expect(summary.lines.reduce((s, l) => s + l.high, 0)).toBe(summary.high);
    }
    expect(six.low).toBeGreaterThan(one.low * 3);
    // One cab for one person, two for six.
    expect(one.lines.find((l) => l.category === "local")!.low).toBe(150);
    expect(six.lines.find((l) => l.category === "local")!.low).toBe(300);
    expect(one.unknownPrices).toBe(1);
  });

  it("report overspending instead of hiding it", () => {
    const summary = computeCosts({ ...base, travelers: 4, rooms: 2, budget: 2000 });
    expect(summary.status).toBe("over");
    expect(summary.shortBy).toBe(summary.low - 2000);
  });

  it("use the traveller's own ticket prices when given", () => {
    const summary = computeCosts({ ...base, travelers: 2, legs: [{ cost: 1500 }] });
    expect(summary.lines.find((l) => l.category === "intercity")).toMatchObject({ low: 1500, high: 1500, basis: "yours" });
  });

  it("leave out the stay when the traveller has one", async () => {
    const inputs = request({ hasStay: true });
    const { plans, destination } = await generateAllPlans(inputs);
    expect(plans[0].stay).toBeNull();
    const costs = costsFor(inputs, plans[0].dayByDay, null, "A", destination!.places, destination);
    expect(costs.lines.some((l) => l.category === "stay")).toBe(false);
  });
});

describe("feasibility", () => {
  const jaipur = findCurated("Jaipur");
  it.each([
    [{ budget: 1000, travelersCount: 4 }, false],
    [{ budget: 3000, durationDays: 10 }, false],
    [{ budget: 5000, hotelPreference: "5 Star" }, false],
    [{ budget: 40000 }, true],
    [{ budget: 6000, travelersCount: 1, durationDays: 2 }, true],
    [{ durationDays: 1, arrivalMinute: 840, departureMinute: 1020 }, false],
  ] as [Partial<PlanningInputs>, boolean][])("%j -> %s", (changes, possible) => {
    expect(checkFeasibility(request(changes), jaipur).possible).toBe(possible);
  });

  it("only suggests changes that really work", () => {
    const inputs = request({ budget: 5000, durationDays: 6 });
    const { suggestions } = checkFeasibility(inputs, jaipur);
    const shorten = suggestions.find((s) => s.code === "SHORTEN");
    expect(shorten).toBeDefined();
    expect(checkFeasibility({ ...inputs, durationDays: Number(shorten!.values.days) }, jaipur).possible).toBe(true);
    const raise = suggestions.find((s) => s.code === "RAISE_BUDGET")!;
    expect(checkFeasibility({ ...inputs, budget: Number(raise.values.amount) }, jaipur).possible).toBe(true);
  });
});

describe("official warnings", () => {
  const link = "https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=17979";
  const title = "Dense Fog over Amritsar, Moga in next 3 hours.";
  it.each([
    ["feed", `<item><title>${title}</title><link>${link}</link></item>`],
    ["web page", `<dd>\n<a href="${link}">${title}</a>\n</dd>`],
  ])("reads the %s form", (_form, text) => {
    expect(matchFeed(text, ["amritsar"])).toEqual([{ id: "17979", title }]);
    expect(matchFeed(text, ["puri"])).toEqual([]);
  });
});
