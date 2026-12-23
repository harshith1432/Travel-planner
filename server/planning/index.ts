import { findCityPosition, getDestination, type DestinationData, type PlaceRecord } from "../places/index.js";
import { chooseByRules, chooseWithGemini, PLAN_GOALS, putMustSeeFirst } from "./choose.js";
import { cheaperTier, computeCosts, mealCosts, midpoint, preferredTier, stayFor, type CostSummary } from "./cost.js";
import { haversineKm } from "./geo.js";
import { buildDays, type TripFrame } from "./schedule.js";
import type { GeneratedPlan, PlanDay, PlanningInputs, PlanStay, PlanType } from "./types.js";
import { checkPlan, type Issue } from "./validate.js";

export type { GeneratedPlan, PlanningInputs } from "./types.js";

export interface PlanningResult {
  plans: GeneratedPlan[];
  source: "gemini" | "rules";
  destination: DestinationData | null;
}

const SIGHTS_PER_DAY = { Relaxed: 2, Moderate: 4, Packed: 6 };

/** Budget style matters for food and stay, so the "Lowest cost" plan uses the cheapest. */
export const styleFor = (type: PlanType, travelStyle: string) => (type === "B" ? "Budget" : travelStyle);

export function sightsPerDay(pace: PlanningInputs["pace"], type: PlanType): number {
  const base = SIGHTS_PER_DAY[pace] ?? SIGHTS_PER_DAY.Moderate;
  if (type === "C") return Math.max(2, base - 1);
  if (type === "D") return Math.min(6, base + 2);
  return base;
}

export function frameFor(inputs: PlanningInputs, destination: DestinationData, type: PlanType): TripFrame {
  return {
    durationDays: inputs.durationDays,
    startDate: inputs.startDate,
    wakeTimePreference: inputs.wakeTimePreference,
    arrivalMinute: inputs.arrivalMinute,
    departureMinute: inputs.departureMinute,
    center: { lat: destination.lat, lon: destination.lon },
    destinationName: destination.name,
    safetyFlag: inputs.safetyFlag,
    comfort: inputs.comfort,
    mealCost: mealCosts(styleFor(type, inputs.travelStyle)),
  };
}

export function distanceBetween(origin: string, destination: { lat: number; lon: number } | null): number | null {
  const from = findCityPosition(origin);
  return from && destination ? haversineKm(from, destination) : null;
}

export function costsFor(inputs: PlanningInputs, days: PlanDay[], stay: PlanStay | null, type: PlanType, places: PlaceRecord[], center: { lat: number; lon: number } | null): CostSummary {
  return computeCosts({
    activities: days.flatMap((d) => d.activities),
    travelers: inputs.travelersCount,
    rooms: inputs.roomsCount,
    days: inputs.durationDays,
    stay,
    travelStyle: styleFor(type, inputs.travelStyle),
    budget: inputs.budget,
    legs: [],
    distanceKm: distanceBetween(inputs.currentLocation, center),
    publishedPlaceIds: new Set(places.filter((p) => p.feeStatus === "published").map((p) => p.id)),
  });
}

function issuesFor(inputs: PlanningInputs, days: PlanDay[], costs: CostSummary, destination: DestinationData): Issue[] {
  const byId = new Map(destination.places.map((p) => [p.id, p]));
  return checkPlan({
    days,
    comfort: inputs.comfort,
    arrivalMinute: inputs.arrivalMinute,
    departureMinute: inputs.departureMinute,
    center: destination,
    closedDays: (id) => byId.get(id)?.closedDays ?? [],
    manySteps: (id) => byId.get(id)?.manySteps ?? null,
    costs,
    mustSee: inputs.mustSee,
  });
}

/** What is good and bad about a plan, read off the plan itself. */
function describe(days: PlanDay[], costs: CostSummary, all: GeneratedPlan[]): { pros: string[]; cons: string[] } {
  const sights = days.flatMap((d) => d.activities).filter((a) => a.placeId);
  const free = sights.filter((a) => a.cost === 0).length;
  const busy = sights.filter((a) => a.expectedCrowd === "High").length;
  const pros: string[] = [`${sights.length} places to see`];
  const cons: string[] = [];
  if (free) pros.push(`${free} of them free to enter`);
  if (!busy && sights.length) pros.push("No stop at a very busy time");
  if (costs.status === "within") pros.push("Fits your budget even at the higher prices");
  if (busy) cons.push(`${busy} ${busy === 1 ? "stop is" : "stops are"} often very busy`);
  if (costs.status === "over") cons.push("Costs more than your budget");
  if (costs.status === "tight") cons.push("Only fits your budget at the lower prices");
  if (all.some((other) => other.attractionsCount >= sights.length + 4)) cons.push("Fewer places than some other plans");
  return { pros, cons };
}

function finish(inputs: PlanningInputs, destination: DestinationData, type: PlanType, name: string, chosen: PlaceRecord[]): GeneratedPlan {
  const frame = frameFor(inputs, destination, type);
  const perDay = sightsPerDay(inputs.pace, type);
  const wanted = chosen.slice(0, perDay * inputs.durationDays + 2);
  const { days } = buildDays(wanted, frame, perDay);

  // An explicit hotel choice is respected; otherwise step down until the plan can fit the budget.
  let stay: PlanStay | null = inputs.hasStay ? null : stayFor(type === "B" ? "budget" : preferredTier(inputs.hotelPreference, inputs.travelStyle));
  let costs = costsFor(inputs, days, stay, type, destination.places, destination);
  while (stay && costs.status === "over" && inputs.hotelPreference === "No Preference") {
    const cheaper = cheaperTier(stay.tier);
    if (!cheaper) break;
    stay = stayFor(cheaper);
    costs = costsFor(inputs, days, stay, type, destination.places, destination);
  }

  const activities = days.flatMap((d) => d.activities);
  return {
    planType: type,
    planName: name,
    dayByDay: days,
    stay,
    walkingDistanceKm: Math.round(activities.reduce((sum, a) => sum + a.walkingDistanceMeters, 0) / 100) / 10,
    attractionsCount: activities.filter((a) => a.placeId).length,
    pros: [],
    cons: [],
    estimatedTotalCost: midpoint(costs),
    issueCount: issuesFor(inputs, days, costs, destination).filter((issue) => issue.level === "problem").length,
  };
}

/** Builds five plans. With no known destination it returns none, and the caller says so. */
export async function generateAllPlans(inputs: PlanningInputs): Promise<PlanningResult> {
  const destination = await getDestination(inputs.destination);
  if (!destination || !destination.places.length) return { plans: [], source: "rules", destination };

  // "Avoid stairs" is a need, not a wish: such places stay out unless the traveller insists.
  const usable = destination.places.filter((p) => !(inputs.comfort.avoidStairs && p.manySteps) || inputs.mustSee.some((w) => p.name.toLowerCase().includes(w.toLowerCase())));
  const fromGemini = await chooseWithGemini(usable, inputs);
  const plans = PLAN_GOALS.map(({ type, name }) => {
    const chosen = fromGemini?.get(type) ?? chooseByRules(usable, inputs, type);
    return finish(inputs, destination, type, name, putMustSeeFirst(chosen, usable, inputs.mustSee));
  });
  for (const plan of plans) {
    const costs = costsFor(inputs, plan.dayByDay, plan.stay, plan.planType, destination.places, destination);
    Object.assign(plan, describe(plan.dayByDay, costs, plans));
  }
  return { plans, source: fromGemini ? "gemini" : "rules", destination };
}
