import type { PlanActivity, PlanStay, StayTier } from "./types.js";

/** The only place that works out what a trip costs. Every price is a range with a stated basis. */

export type CostCategory = "intercity" | "local" | "stay" | "food" | "tickets" | "shopping" | "spare";
export type CostBasis = "published" | "yours" | "estimate";

export interface CostLine {
  category: CostCategory;
  low: number;
  high: number;
  basis: CostBasis;
  /** Machine-readable detail; the screen turns it into words. */
  detail: Record<string, number | string>;
}

export interface CostSummary {
  lines: CostLine[];
  low: number;
  high: number;
  perPersonLow: number;
  perPersonHigh: number;
  budget: number;
  status: "within" | "tight" | "over";
  /** How far the cheapest likely total is above the budget, or 0. */
  shortBy: number;
  /** Stops whose ticket price is not known. */
  unknownPrices: number;
}

/** Rough room prices per night across India. Labelled as estimates everywhere they are shown. */
export const STAY_TIERS: Record<StayTier, { low: number; high: number }> = {
  dharamshala: { low: 300, high: 900 },
  budget: { low: 700, high: 1600 },
  homestay: { low: 1200, high: 2800 },
  threeStar: { low: 2000, high: 4200 },
  fourStar: { low: 4200, high: 8000 },
  fiveStar: { low: 8500, high: 20000 },
};

/** Per person per day. */
const FOOD_PER_DAY: Record<string, [number, number]> = { Budget: [250, 500], Balanced: [450, 900], Luxury: [1200, 2500] };
const UNKNOWN_TICKET_HIGH = 100;
const SEATS: Record<string, number> = { Auto: 3, Cab: 4 };

export function mealCosts(travelStyle: string): { breakfast: number; lunch: number; dinner: number } {
  const [low, high] = FOOD_PER_DAY[travelStyle] ?? FOOD_PER_DAY.Balanced;
  const day = (low + high) / 2;
  return { breakfast: Math.round(day * 0.2), lunch: Math.round(day * 0.35), dinner: Math.round(day * 0.45) };
}

export interface CostInput {
  activities: Pick<PlanActivity, "type" | "cost" | "transportFromPrevious" | "placeId" | "isUserAdded">[];
  travelers: number;
  rooms: number;
  days: number;
  stay: PlanStay | null;
  travelStyle: string;
  budget: number;
  /** Trains, buses or flights the traveller entered. Costs are for the whole group. */
  legs: { cost: number }[];
  /** Straight-line kilometres to the destination, or null when a place is not known. */
  distanceKm: number | null;
  /** Prices with an official or partner page behind them, by place id. */
  publishedPlaceIds: Set<string>;
}

/** Return fare for one person: ordinary bus or sleeper class up to AC 3-tier. */
export function intercityRange(distanceKm: number): { low: number; high: number } {
  const roadDistance = distanceKm * 1.3;
  return { low: Math.max(60, roadDistance * 0.6) * 2, high: Math.max(150, roadDistance * 2.2) * 2 };
}

export function computeCosts(input: CostInput): CostSummary {
  const { activities, travelers, rooms, days, stay, travelStyle, budget, legs, distanceKm } = input;
  const lines: CostLine[] = [];
  const add = (category: CostCategory, low: number, high: number, basis: CostBasis, detail: CostLine["detail"] = {}) =>
    lines.push({ category, low: Math.round(low), high: Math.round(high), basis, detail });

  const paidLegs = legs.filter((leg) => leg.cost > 0);
  if (paidLegs.length) {
    const total = paidLegs.reduce((sum, leg) => sum + leg.cost, 0);
    add("intercity", total, total, "yours", { tickets: paidLegs.length });
  } else if (distanceKm !== null && distanceKm > 15) {
    const fare = intercityRange(distanceKm);
    add("intercity", fare.low * travelers, fare.high * travelers, "estimate", { km: Math.round(distanceKm * 1.3) });
  }

  let local = 0;
  for (const { transportFromPrevious: leg } of activities) {
    if (!leg || !leg.estCost) continue;
    local += leg.estCost * (SEATS[leg.mode] ? Math.ceil(travelers / SEATS[leg.mode]) : travelers);
  }
  if (local > 0) add("local", local * 0.75, local * 1.3, "estimate");

  const nights = Math.max(0, days - 1);
  if (stay && nights > 0) {
    add("stay", stay.low * rooms * nights, stay.high * rooms * nights, stay.isActualPrice ? "yours" : "estimate", { rooms, nights, tier: stay.tier });
  }

  const [foodLow, foodHigh] = FOOD_PER_DAY[travelStyle] ?? FOOD_PER_DAY.Balanced;
  add("food", foodLow * travelers * days, foodHigh * travelers * days, "estimate", { days });

  const ticketed = activities.filter((a) => a.type !== "Food" && a.type !== "Hotel" && a.type !== "Transport");
  const known = ticketed.reduce((sum, a) => sum + (a.cost ?? 0), 0) * travelers;
  const unknownPrices = ticketed.filter((a) => a.cost === null).length;
  const paid = ticketed.filter((a) => (a.cost ?? 0) > 0);
  const allPublished = paid.length > 0 && !unknownPrices && paid.every((a) => a.placeId && input.publishedPlaceIds.has(a.placeId));
  if (known > 0 || unknownPrices > 0) {
    add("tickets", known, known + unknownPrices * UNKNOWN_TICKET_HIGH * travelers, allPublished ? "published" : "estimate", { unknown: unknownPrices });
  }

  // Shopping was about a fifth of urban holiday spending in the 2025-26 national survey.
  const baseLow = lines.reduce((sum, line) => sum + line.low, 0);
  const baseHigh = lines.reduce((sum, line) => sum + line.high, 0);
  add("shopping", baseLow * 0.05, baseHigh * 0.2, "estimate");
  add("spare", baseLow * 0.05, baseHigh * 0.1, "estimate");

  const low = lines.reduce((sum, line) => sum + line.low, 0);
  const high = lines.reduce((sum, line) => sum + line.high, 0);
  return {
    lines,
    low,
    high,
    perPersonLow: Math.round(low / travelers),
    perPersonHigh: Math.round(high / travelers),
    budget,
    status: low > budget ? "over" : high > budget ? "tight" : "within",
    shortBy: Math.max(0, low - budget),
    unknownPrices,
  };
}

export const midpoint = (summary: Pick<CostSummary, "low" | "high">) => Math.round((summary.low + summary.high) / 2);

const TIER_BY_PREFERENCE: Record<string, StayTier> = {
  Dharamshala: "dharamshala",
  "Budget Hotel": "budget",
  Homestay: "homestay",
  "3 Star": "threeStar",
  "4 Star": "fourStar",
  "5 Star": "fiveStar",
};
const TIER_BY_STYLE: Record<string, StayTier> = { Budget: "budget", Balanced: "threeStar", Luxury: "fourStar" };

export function stayFor(tier: StayTier): PlanStay {
  return { tier, ...STAY_TIERS[tier], name: null, isActualPrice: false };
}

export function preferredTier(hotelPreference: string, travelStyle: string): StayTier {
  return TIER_BY_PREFERENCE[hotelPreference] ?? TIER_BY_STYLE[travelStyle] ?? "budget";
}

const TIER_ORDER: StayTier[] = ["dharamshala", "budget", "homestay", "threeStar", "fourStar", "fiveStar"];

export function cheaperTier(tier: StayTier): StayTier | null {
  return TIER_ORDER[TIER_ORDER.indexOf(tier) - 1] ?? null;
}
