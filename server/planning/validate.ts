import { weekdayOf } from "../../shared/dates.js";
import type { CostSummary } from "./cost.js";
import { haversineKm, parseOpeningHours, type LatLon } from "./geo.js";
import type { Comfort } from "./types.js";

export type IssueCode =
  | "CLOSED_THAT_DAY"
  | "CLOSED_ON_ARRIVAL"
  | "CLOSES_DURING_VISIT"
  | "HOURS_NOT_KNOWN"
  | "OVERLAP"
  | "NOT_ENOUGH_TRAVEL_TIME"
  | "BEFORE_ARRIVAL"
  | "AFTER_DEPARTURE"
  | "TOO_LATE"
  | "WALK_TOO_LONG"
  | "MANY_STEPS"
  | "STEPS_NOT_KNOWN"
  | "UNCHECKED_PLACE"
  | "FAR_FROM_DESTINATION"
  | "OVER_BUDGET"
  | "BUDGET_TIGHT"
  | "MUST_SEE_MISSING"
  | "EMPTY_DAY";

export interface Issue {
  code: IssueCode;
  /** "problem": the plan breaks a rule. "check": the traveller should confirm something. */
  level: "problem" | "check";
  dayNumber: number | null;
  activityId: string | null;
  /** Values for the message, e.g. a place name or a time. */
  values: Record<string, string | number>;
}

export interface CheckedActivity {
  id: string;
  type: string;
  location: string;
  placeId: string | null;
  startMinutes: number;
  durationMinutes: number;
  openingHours: string | null;
  walkingDistanceMeters: number | null;
  transportFromPrevious: { estMinutes: number } | null;
  lat: number | null;
  lon: number | null;
  isUserAdded: boolean;
}

export interface CheckInput {
  days: { dayNumber: number; date: string | null; activities: CheckedActivity[] }[];
  comfort: Comfort;
  arrivalMinute: number | null;
  departureMinute: number | null;
  center: LatLon | null;
  closedDays: (placeId: string) => number[];
  manySteps: (placeId: string) => boolean | null;
  costs: CostSummary | null;
  mustSee: string[];
}

const FAR_KM = 90;
const isSight = (a: CheckedActivity) => a.type === "Sightseeing" || a.type === "Shopping";

/** Checks a finished plan. It never changes anything, so it can run on every read. */
export function checkPlan(input: CheckInput): Issue[] {
  const issues: Issue[] = [];
  const { comfort } = input;

  input.days.forEach((day) => {
    const add = (code: IssueCode, level: Issue["level"], activity: CheckedActivity | null, values: Issue["values"] = {}) =>
      issues.push({ code, level, dayNumber: day.dayNumber, activityId: activity?.id ?? null, values: activity ? { place: activity.location, ...values } : values });

    if (!day.activities.some((a) => isSight(a) || a.isUserAdded)) add("EMPTY_DAY", "check", null);

    const midnight = (day.dayNumber - 1) * 1440;
    const arrival = input.arrivalMinute === null ? null : input.arrivalMinute - midnight;
    const departure = input.departureMinute === null ? null : input.departureMinute - midnight;

    day.activities.forEach((activity, i) => {
      const end = activity.startMinutes + activity.durationMinutes;
      const previous = day.activities[i - 1];
      if (previous) {
        const free = activity.startMinutes - (previous.startMinutes + previous.durationMinutes);
        if (free < 0) add("OVERLAP", "problem", activity, { other: previous.location });
        else if (free < (activity.transportFromPrevious?.estMinutes ?? 0)) add("NOT_ENOUGH_TRAVEL_TIME", "problem", activity, { minutes: activity.transportFromPrevious!.estMinutes });
      }
      if (end > 24 * 60 || activity.startMinutes >= 23 * 60) add("TOO_LATE", "problem", activity);
      if (arrival !== null && activity.startMinutes < arrival) add("BEFORE_ARRIVAL", "problem", activity);
      if (departure !== null && end > departure) add("AFTER_DEPARTURE", "problem", activity);

      const walk = activity.walkingDistanceMeters ?? 0;
      if (comfort.maxWalkMeters !== null && walk > comfort.maxWalkMeters) add("WALK_TOO_LONG", "problem", activity, { meters: walk, limit: comfort.maxWalkMeters });

      if (!isSight(activity)) return;

      if (activity.placeId && day.date && input.closedDays(activity.placeId).includes(weekdayOf(day.date))) {
        add("CLOSED_THAT_DAY", "problem", activity);
      } else {
        const hours = parseOpeningHours(activity.openingHours);
        if (!hours) add("HOURS_NOT_KNOWN", "check", activity);
        else if (activity.startMinutes < hours.openMin || activity.startMinutes >= hours.closeMin) add("CLOSED_ON_ARRIVAL", "problem", activity, { hours: activity.openingHours! });
        else if (end > hours.closeMin) add("CLOSES_DURING_VISIT", "problem", activity, { hours: activity.openingHours! });
      }

      if (!activity.placeId) add("UNCHECKED_PLACE", "check", activity);
      if (input.center && activity.lat !== null && activity.lon !== null && haversineKm(input.center, { lat: activity.lat, lon: activity.lon }) > FAR_KM) {
        add("FAR_FROM_DESTINATION", "problem", activity);
      }
      if (comfort.avoidStairs) {
        const steps = activity.placeId ? input.manySteps(activity.placeId) : null;
        if (steps === true) add("MANY_STEPS", "problem", activity);
        else if (steps === null) add("STEPS_NOT_KNOWN", "check", activity);
      }
    });
  });

  const planned = input.days.flatMap((d) => d.activities.map((a) => a.location.toLowerCase()));
  for (const wish of input.mustSee) {
    if (!planned.some((name) => name.includes(wish.toLowerCase()))) {
      issues.push({ code: "MUST_SEE_MISSING", level: "problem", dayNumber: null, activityId: null, values: { place: wish } });
    }
  }
  if (input.costs?.status === "over") {
    issues.push({ code: "OVER_BUDGET", level: "problem", dayNumber: null, activityId: null, values: { amount: input.costs.shortBy } });
  } else if (input.costs?.status === "tight") {
    issues.push({ code: "BUDGET_TIGHT", level: "check", dayNumber: null, activityId: null, values: { amount: input.costs.high - input.costs.budget } });
  }
  return issues;
}
