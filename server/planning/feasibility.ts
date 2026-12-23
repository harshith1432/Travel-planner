import { findCityPosition, type DestinationData } from "../places/index.js";
import { computeCosts, preferredTier, stayFor } from "./cost.js";
import { distanceBetween } from "./index.js";
import type { PlanningInputs } from "./types.js";

export interface Feasibility {
  possible: boolean;
  lowestCost: number;
  problems: { code: "BUDGET_TOO_LOW" | "NO_TIME" | "MUST_SEE_UNKNOWN" | "UNKNOWN_DESTINATION" | "TRAVEL_TOO_LONG"; values: Record<string, string | number> }[];
  /** Changes that would make the request work, each checked with the same sums. */
  suggestions: { code: "SHORTEN" | "CHEAPER_STAY" | "RAISE_BUDGET" | "ADD_DAY"; values: Record<string, string | number> }[];
}

function lowest(inputs: PlanningInputs, distanceKm: number | null): number {
  return computeCosts({
    activities: [],
    travelers: inputs.travelersCount,
    rooms: inputs.roomsCount,
    days: inputs.durationDays,
    stay: inputs.hasStay ? null : stayFor(inputs.hotelPreference === "No Preference" ? "dharamshala" : preferredTier(inputs.hotelPreference, inputs.travelStyle)),
    travelStyle: "Budget",
    budget: inputs.budget,
    legs: [],
    distanceKm,
    publishedPlaceIds: new Set(),
  }).low;
}

/** Compares a request with the lowest likely cost and time, before any plan is made. */
export function checkFeasibility(inputs: PlanningInputs, destination: DestinationData | null): Feasibility {
  const center = destination ?? findCityPosition(inputs.destination);
  const distanceKm = distanceBetween(inputs.currentLocation, center);
  const problems: Feasibility["problems"] = [];
  const suggestions: Feasibility["suggestions"] = [];

  const lowestCost = lowest(inputs, distanceKm);
  if (lowestCost > inputs.budget) {
    problems.push({ code: "BUDGET_TOO_LOW", values: { short: lowestCost - inputs.budget, lowest: lowestCost } });
    for (let days = inputs.durationDays - 1; days >= 1; days--) {
      if (lowest({ ...inputs, durationDays: days }, distanceKm) <= inputs.budget) {
        suggestions.push({ code: "SHORTEN", values: { days } });
        break;
      }
    }
    if (!inputs.hasStay && !["No Preference", "Dharamshala"].includes(inputs.hotelPreference) && lowest({ ...inputs, hotelPreference: "Dharamshala" }, distanceKm) <= inputs.budget) {
      suggestions.push({ code: "CHEAPER_STAY", values: {} });
    }
    suggestions.push({ code: "RAISE_BUDGET", values: { amount: Math.ceil(lowestCost / 500) * 500 } });
  }

  if (inputs.durationDays === 1 && inputs.arrivalMinute !== null && inputs.departureMinute !== null && inputs.departureMinute - inputs.arrivalMinute < 300) {
    problems.push({ code: "NO_TIME", values: {} });
    suggestions.push({ code: "ADD_DAY", values: { days: 2 } });
  }
  // About 45 km/h door to door by road or rail, there and back.
  const hoursEachWay = distanceKm === null ? 0 : Math.round((distanceKm * 1.3) / 45);
  if (inputs.durationDays * 24 < hoursEachWay * 2) problems.push({ code: "TRAVEL_TOO_LONG", values: { hours: hoursEachWay } });

  if (!destination || !destination.places.length) {
    problems.push({ code: "UNKNOWN_DESTINATION", values: { place: inputs.destination } });
  } else {
    for (const wish of inputs.mustSee) {
      if (!destination.places.some((p) => p.name.toLowerCase().includes(wish.toLowerCase()))) problems.push({ code: "MUST_SEE_UNKNOWN", values: { place: wish } });
    }
  }
  return { possible: !problems.some((p) => p.code === "BUDGET_TOO_LOW" || p.code === "NO_TIME"), lowestCost, problems, suggestions };
}
