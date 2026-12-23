import { randomUUID } from "crypto";
import { weekdayOf, addDays } from "../../shared/dates.js";
import type { PlaceRecord } from "../places/types.js";
import { buildTransportLeg, formatDuration, minutesToTime, parseOpeningHours, roadKm, type LatLon } from "./geo.js";
import type { Comfort, PlanActivity, PlanDay } from "./types.js";

/** Time kept free after every stop for queues, parking and small delays. */
export const BUFFER_MINUTES = 15;
const LUNCH_FROM = 12 * 60 + 15;
const LUNCH_LATEST = 14 * 60 + 15;
const LUNCH_MINUTES = 60;
const DINNER_FROM = 19 * 60;
const DINNER_MINUTES = 75;
const BREAKFAST_MINUTES = 40;
const REST_MINUTES = 60;
const BREAK_MINUTES = 20;
/** Waiting longer than this for a place to open means the order is wrong. */
const MAX_WAIT_MINUTES = 60;
const LAST_SIGHT_ENDS = 20 * 60;
const SAFETY_LAST_SIGHT_ENDS = 18 * 60 + 30;

export interface DayContext {
  dayNumber: number;
  date: string | null;
  /** Earliest and latest minute of the day the plan may use. */
  startMinutes: number;
  endMinutes: number;
  origin: LatLon;
  destinationName: string;
  safetyFlag: boolean;
  comfort: Comfort;
  mealCost: { breakfast: number; lunch: number; dinner: number };
}

/** A stop to be placed on a day: a sight, or something the traveller added. */
export interface Stop {
  id: string;
  placeId: string | null;
  name: string;
  label: string;
  type: PlanActivity["type"];
  cost: number | null;
  minutes: number;
  openingHours: string | null;
  closedDays: number[];
  indoor: boolean;
  popularity: number | null;
  point: LatLon | null;
  isLocked: boolean;
  isUserAdded: boolean;
}

export function stopFromPlace(place: PlaceRecord): Stop {
  return {
    id: randomUUID(),
    placeId: place.id,
    name: place.name,
    label: `Visit ${place.name}`,
    type: place.category === "Shopping" ? "Shopping" : "Sightseeing",
    cost: place.fee,
    minutes: place.visitMinutes,
    openingHours: place.openingHours,
    closedDays: place.closedDays,
    indoor: place.indoor,
    popularity: place.popularity,
    point: { lat: place.lat, lon: place.lon },
    isLocked: false,
    isUserAdded: false,
  };
}

export function crowdFor(popularity: number | null, date: string | null, startMinutes: number): PlanActivity["expectedCrowd"] {
  if (popularity === null) return null;
  const isWeekend = date !== null && [0, 6].includes(weekdayOf(date));
  const isEarly = startMinutes < 9 * 60;
  const score = popularity + (isWeekend ? 10 : 0) - (isEarly ? 20 : 0);
  return score >= 90 ? "High" : score >= 65 ? "Medium" : "Low";
}

export function isMeal(activity: { type: string; activity?: string; label?: string }): boolean {
  return activity.type === "Food" && /^(Breakfast|Lunch|Dinner)\b/.test(activity.activity ?? activity.label ?? "");
}

export function isBreak(activity: { type: string; placeId?: string | null; isUserAdded?: boolean }): boolean {
  return activity.type === "Leisure" && !activity.placeId && !activity.isUserAdded;
}

interface Simulation {
  activities: PlanActivity[];
  /** Lower is better. Broken opening hours outweigh any amount of travel. */
  penalty: number;
  /** Stops that do not fit in this order. */
  misfits: Set<string>;
}

/** Walks through the day in the given order, adding travel, meals, breaks and spare time. */
function simulate(stops: Stop[], ctx: DayContext): Simulation {
  const activities: PlanActivity[] = [];
  const misfits = new Set<string>();
  const { comfort } = ctx;
  const lastSightEnds = Math.min(ctx.endMinutes, ctx.safetyFlag ? SAFETY_LAST_SIGHT_ENDS : LAST_SIGHT_ENDS);
  let cursor = ctx.startMinutes;
  let here = ctx.origin;
  let penalty = 0;
  let sinceBreak = 0;
  let hadLunch = false;

  const push = (item: Omit<PlanActivity, "time" | "duration" | "startMinutes" | "bufferMinutesAfter"> & { start: number }, buffer: number) => {
    const { start, ...rest } = item;
    activities.push({ ...rest, startMinutes: start, time: minutesToTime(start), duration: formatDuration(rest.durationMinutes), bufferMinutesAfter: buffer });
    cursor = start + rest.durationMinutes + buffer;
  };

  // Meals and breaks that would run past the end of the day are left out.
  const pushPause = (name: string, type: "Food" | "Leisure", minutes: number, cost: number, start = cursor) =>
    start + minutes <= ctx.endMinutes &&
    push(
      {
        id: randomUUID(), placeId: null, start, durationMinutes: minutes, activity: name, location: `Near your ${activities.length ? "last stop" : "stay"}, ${ctx.destinationName}`,
        cost, type, walkingDistanceMeters: 0, expectedCrowd: null, openingHours: null, indoor: true, lat: here.lat, lon: here.lon,
        transportFromPrevious: null, isLocked: false, isUserAdded: false,
      },
      5
    );

  const pushLunch = () => {
    pushPause("Lunch", "Food", LUNCH_MINUTES, ctx.mealCost.lunch, Math.max(cursor, LUNCH_FROM));
    hadLunch = true;
    sinceBreak = 0;
    if (comfort.restAfterLunch) pushPause("Rest", "Leisure", REST_MINUTES, 0);
  };

  if (cursor < 10 * 60) pushPause("Breakfast", "Food", BREAKFAST_MINUTES, ctx.mealCost.breakfast);

  for (const stop of stops) {
    if (comfort.breakEveryMinutes && sinceBreak >= comfort.breakEveryMinutes) {
      pushPause("Break and toilet stop", "Leisure", BREAK_MINUTES, 0);
      sinceBreak = 0;
    }
    const km = stop.point ? roadKm(here, stop.point) : 0;
    const legAt = (minute: number) => (stop.point ? buildTransportLeg(km, { afterDark: minute >= 19 * 60 || minute < 6 * 60, safetyFlag: ctx.safetyFlag, maxWalkMeters: comfort.maxWalkMeters }) : null);

    // Eat before setting off if this stop would push lunch too late.
    const roughEnd = cursor + (legAt(cursor)?.estMinutes ?? 0) + stop.minutes;
    if (!hadLunch && cursor >= LUNCH_FROM - 45 && roughEnd > LUNCH_LATEST - 30) pushLunch();
    else if (!hadLunch && roughEnd > LUNCH_LATEST && cursor >= 11 * 60) pushLunch();

    const leg = legAt(cursor);
    let start = cursor + (leg?.estMinutes ?? 0);
    penalty += leg?.estMinutes ?? 0;

    const hours = parseOpeningHours(stop.openingHours);
    if (hours) {
      if (start < hours.openMin) {
        const wait = hours.openMin - start;
        penalty += wait * 1.5;
        if (wait > MAX_WAIT_MINUTES) misfits.add(stop.id);
        start = hours.openMin;
      }
      if (start + stop.minutes > hours.closeMin) misfits.add(stop.id);
    }
    if (ctx.date !== null && stop.closedDays.includes(weekdayOf(ctx.date))) misfits.add(stop.id);
    if (start + stop.minutes > lastSightEnds) misfits.add(stop.id);

    push(
      {
        id: stop.id, placeId: stop.placeId, start, durationMinutes: stop.minutes, activity: stop.label, location: stop.name, cost: stop.cost, type: stop.type,
        walkingDistanceMeters: leg?.mode === "Walk" ? Math.round(km * 1000) : 0, expectedCrowd: crowdFor(stop.popularity, ctx.date, start),
        openingHours: stop.openingHours, indoor: stop.indoor, lat: stop.point?.lat ?? null, lon: stop.point?.lon ?? null,
        transportFromPrevious: leg, isLocked: stop.isLocked, isUserAdded: stop.isUserAdded,
      },
      BUFFER_MINUTES
    );
    sinceBreak += (leg?.estMinutes ?? 0) + stop.minutes;
    if (stop.point) here = stop.point;
    if (!hadLunch && cursor >= LUNCH_FROM) pushLunch();
    if (stop.popularity !== null && stop.popularity >= 85) penalty += Math.max(0, start - 11 * 60) / 30; // busy places early
  }

  if (!hadLunch && cursor < LUNCH_LATEST && ctx.endMinutes > LUNCH_LATEST) pushLunch();
  if (ctx.endMinutes >= DINNER_FROM + DINNER_MINUTES) pushPause("Dinner", "Food", DINNER_MINUTES, ctx.mealCost.dinner, Math.max(cursor, DINNER_FROM + 30));

  return { activities, penalty: penalty + misfits.size * 10_000, misfits };
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items;
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) yield [items[i], ...tail];
  }
}

function toDay(ctx: DayContext, activities: PlanActivity[]): PlanDay {
  return { dayNumber: ctx.dayNumber, title: `Day ${ctx.dayNumber} in ${ctx.destinationName}`, date: ctx.date, activities };
}

/** Times a day without changing its order. Used after every edit the traveller makes. */
export function timeDay(stops: Stop[], ctx: DayContext): PlanDay {
  return toDay(ctx, simulate(stops, ctx).activities);
}

/**
 * Finds the best order for a day. Stops that fit in no order are left out, starting with the
 * least important (the end of `stops`); locked stops always stay.
 */
export function arrangeDay(stops: Stop[], ctx: DayContext): { day: PlanDay; dropped: Stop[] } {
  const dropped: Stop[] = [];
  let remaining = [...stops];
  for (;;) {
    let best: Simulation | null = null;
    // Up to 6 stops means at most 720 orders to try.
    const orders = remaining.length <= 6 ? permutations(remaining) : [remaining];
    for (const order of orders) {
      const result = simulate(order, ctx);
      if (!best || result.penalty < best.penalty) best = result;
    }
    const result = best!;
    const removable = result.misfits.size ? remaining.filter((stop) => !stop.isLocked) : [];
    if (!removable.length) return { day: toDay(ctx, result.activities), dropped };
    const out = [...removable].reverse().find((stop) => result.misfits.has(stop.id)) ?? removable[removable.length - 1];
    dropped.push(out);
    remaining = remaining.filter((stop) => stop !== out);
  }
}

const START_BY_WAKE = { Early: 7 * 60, Standard: 8 * 60 + 30, Late: 10 * 60 };

export interface TripFrame {
  durationDays: number;
  startDate: string | null;
  wakeTimePreference: "Early" | "Standard" | "Late";
  /** Minutes after midnight at the start of day 1, so a late train can arrive on day 2. */
  arrivalMinute: number | null;
  departureMinute: number | null;
  center: LatLon;
  destinationName: string;
  safetyFlag: boolean;
  comfort: Comfort;
  mealCost: DayContext["mealCost"];
}

export function dayContext(frame: TripFrame, dayNumber: number): DayContext {
  let startMinutes = START_BY_WAKE[frame.wakeTimePreference] ?? START_BY_WAKE.Standard;
  let endMinutes = frame.safetyFlag ? 21 * 60 : 22 * 60;
  const midnight = (dayNumber - 1) * 1440;
  // Leave an hour to get from the station to the stay, and two to get back.
  if (frame.arrivalMinute !== null) startMinutes = Math.max(startMinutes, frame.arrivalMinute - midnight + 60);
  if (frame.departureMinute !== null) endMinutes = Math.min(endMinutes, frame.departureMinute - midnight - 120);
  return {
    dayNumber,
    date: frame.startDate ? addDays(frame.startDate, dayNumber - 1) : null,
    startMinutes,
    endMinutes: Math.max(startMinutes, endMinutes),
    origin: frame.center,
    destinationName: frame.destinationName,
    safetyFlag: frame.safetyFlag,
    comfort: frame.comfort,
    mealCost: frame.mealCost,
  };
}

/**
 * Spreads places over the trip. `places` is in order of preference. Each day starts from the
 * best place left and takes its nearest neighbours, so a day stays in one part of town.
 */
export function buildDays(places: PlaceRecord[], frame: TripFrame, perDay: number): { days: PlanDay[]; unused: PlaceRecord[] } {
  let pool = [...places];
  const days: PlanDay[] = [];
  for (let dayNumber = 1; dayNumber <= frame.durationDays; dayNumber++) {
    const ctx = dayContext(frame, dayNumber);
    const daysLeft = frame.durationDays - dayNumber + 1;
    const isOpen = (place: PlaceRecord) => ctx.date === null || !place.closedDays.includes(weekdayOf(ctx.date));
    // Share what is left instead of filling the first days and leaving the last ones empty.
    const target = Math.min(perDay, Math.ceil(pool.length / daysLeft));
    const seed = pool.find(isOpen);
    const chosen = seed
      ? [seed, ...pool.filter((p) => p !== seed && isOpen(p)).sort((a, b) => nearness(seed, a, pool) - nearness(seed, b, pool)).slice(0, target - 1)]
      : [];
    const byId = new Map(chosen.map((place) => [place.id, place]));
    const { day } = arrangeDay(chosen.map(stopFromPlace), ctx);
    for (const activity of day.activities) if (activity.placeId) byId.delete(activity.placeId);
    // Whatever did not fit today can still go on a later day.
    pool = pool.filter((place) => !chosen.includes(place) || byId.has(place.id));
    days.push(day);
  }
  return { days, unused: pool };
}

/** Distance from the day's first place, with a small cost for being low on the preference list. */
function nearness(seed: PlaceRecord, place: PlaceRecord, pool: PlaceRecord[]): number {
  return roadKm(seed, place) + pool.indexOf(place) * 0.6;
}
