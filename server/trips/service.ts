import type { Activity, Day, IntercityLeg, Prisma, Trip } from "@prisma/client";
import { prisma, fromJson, toJson } from "../db.js";
import { addDays, weekdayOf } from "../../shared/dates.js";
import { getKnownDestination, type DestinationData, type PlaceRecord } from "../places/index.js";
import { chooseByRules } from "../planning/choose.js";
import { cheaperTier, computeCosts, midpoint, STAY_TIERS, stayFor, type CostSummary } from "../planning/cost.js";
import { haversineKm, parseDuration, roadKm, timeToMinutes } from "../planning/geo.js";
import { distanceBetween, frameFor, sightsPerDay, styleFor } from "../planning/index.js";
import { arrangeDay, dayContext, isBreak, isMeal, stopFromPlace, timeDay, type Stop, type TripFrame } from "../planning/schedule.js";
import type { GeneratedPlan, PlanActivity, PlanDay, PlanningInputs, PlanStay, PlanType, StayTier } from "../planning/types.js";
import { checkPlan, type CheckedActivity, type Issue } from "../planning/validate.js";
import type { TripWeather } from "./alerts.js";
import { HttpError } from "../validate.js";
import { activeLeg, comfortOf, inputsFromTrip, type LegTimes } from "./inputs.js";

type Db = Prisma.TransactionClient;
type DayRow = Day & { activities: Activity[] };

const withDays = { days: { orderBy: { dayNumber: "asc" as const }, include: { activities: true } }, legs: true };

export interface LoadedTrip {
  trip: Trip;
  days: DayRow[];
  legs: IntercityLeg[];
  inputs: PlanningInputs;
  destination: DestinationData | null;
  frame: TripFrame;
  planType: PlanType;
}

const startOf = (a: Activity) => a.startMinutes ?? timeToMinutes(a.time);
const minutesOf = (a: Activity) => a.durationMinutes ?? parseDuration(a.duration);

export async function loadTrip(id: string, db: Db = prisma): Promise<LoadedTrip> {
  const { days, legs, ...trip } = await db.trip.findUniqueOrThrow({ where: { id }, include: withDays });
  // Trips made before activities had an order fall back to their start time.
  for (const day of days) day.activities.sort((a, b) => a.position - b.position || startOf(a) - startOf(b));
  const destination = await getKnownDestination(trip.destination);
  const inputs = inputsFromTrip(trip, legs);
  const planType = trip.planType as PlanType;
  const firstPoint = days.flatMap((d) => d.activities).find((a) => a.lat !== null && a.lon !== null);
  const center = destination ?? { key: "", name: trip.destination, lat: firstPoint?.lat ?? 0, lon: firstPoint?.lon ?? 0, source: "", places: [] };
  return { trip, days, legs, inputs, destination, planType, frame: frameFor(inputs, center, planType) };
}

// ---------------------------------------------------------------- writing plans

function scheduleFields(activity: PlanActivity, position: number) {
  return {
    position,
    time: activity.time,
    startMinutes: activity.startMinutes,
    durationMinutes: activity.durationMinutes,
    duration: activity.duration,
    walkingDistanceMeters: activity.walkingDistanceMeters,
    expectedCrowd: activity.expectedCrowd,
    transportFromPreviousJson: toJson(activity.transportFromPrevious),
    bufferMinutesAfter: activity.bufferMinutesAfter,
  };
}

function newRow(activity: PlanActivity, position: number) {
  return {
    ...scheduleFields(activity, position),
    id: activity.id,
    activity: activity.activity,
    location: activity.location,
    cost: activity.cost,
    type: activity.type,
    openingHours: activity.openingHours,
    weatherConstraint: activity.indoor ? "indoor" : "outdoor",
    lat: activity.lat,
    lon: activity.lon,
    isLocked: activity.isLocked,
    isUserAdded: activity.isUserAdded,
    placeId: activity.placeId,
  };
}

/** Writes a timed day. Rows that stay keep their booking, lock and "done" marks. */
async function writeDay(db: Db, dayId: string, existing: Activity[], day: PlanDay): Promise<void> {
  const keep = new Set(day.activities.map((a) => a.id));
  await db.activity.deleteMany({ where: { dayId, id: { notIn: [...keep] } } });
  const known = new Set(existing.map((a) => a.id));
  for (const [position, activity] of day.activities.entries()) {
    if (known.has(activity.id)) await db.activity.update({ where: { id: activity.id }, data: scheduleFields(activity, position) });
    else await db.activity.create({ data: { ...newRow(activity, position), dayId } });
  }
}

export async function writePlan(db: Db, tripId: string, plan: GeneratedPlan, source?: string): Promise<void> {
  await db.day.deleteMany({ where: { tripId } });
  for (const day of plan.dayByDay) {
    await db.day.create({
      data: { tripId, dayNumber: day.dayNumber, title: day.title, date: day.date ?? "", activities: { create: day.activities.map(newRow) } },
    });
  }
  await db.trip.update({
    where: { id: tripId },
    data: {
      planType: plan.planType,
      planName: plan.planName,
      hotelOptionsJson: toJson(plan.stay ? [plan.stay] : []),
      prosJson: toJson(plan.pros),
      consJson: toJson(plan.cons),
      ...(source ? { planSource: source } : {}),
    },
  });
}

// ---------------------------------------------------------------- undo

const SNAPSHOT_FIELDS = [
  "planType", "planName", "planSource", "hotelOptionsJson", "prosJson", "consJson", "alternativePlansJson", "startDate", "durationDays", "travelersCount",
  "roomsCount", "totalBudget", "hasStay", "comfortJson", "pace", "wakeTimePreference", "interestsJson", "mustSeeJson", "niceToSeeJson", "arrivalTime", "departureTime",
] as const;
const KEEP_REVISIONS = 20;

export async function saveRevision(db: Db, tripId: string, label: string): Promise<void> {
  const { days, legs, ...trip } = await db.trip.findUniqueOrThrow({ where: { id: tripId }, include: withDays });
  const fields = Object.fromEntries(SNAPSHOT_FIELDS.map((field) => [field, trip[field]]));
  await db.tripRevision.create({ data: { tripId, label, snapshotJson: toJson({ fields, days, legs }) } });
  const old = await db.tripRevision.findMany({ where: { tripId }, orderBy: { createdAt: "desc" }, skip: KEEP_REVISIONS, select: { id: true } });
  if (old.length) await db.tripRevision.deleteMany({ where: { id: { in: old.map((r) => r.id) } } });
}

/** Puts back the plan from before the last edit. Returns what was undone, or null. */
export async function undo(tripId: string): Promise<string | null> {
  return prisma.$transaction(async (db) => {
    const last = await db.tripRevision.findFirst({ where: { tripId }, orderBy: { createdAt: "desc" } });
    if (!last) return null;
    const { fields, days, legs } = JSON.parse(last.snapshotJson) as { fields: Record<string, unknown>; days: DayRow[]; legs: IntercityLeg[] };
    // "Done" and "booked" record what really happened, so undo does not take them back.
    const current = new Map((await db.activity.findMany({ where: { day: { tripId } } })).map((a) => [a.id, a]));
    const marks = (id: string) => {
      const row = current.get(id);
      return row ? { completedAt: row.completedAt, bookingStatus: row.bookingStatus, bookingId: row.bookingId } : {};
    };
    await db.day.deleteMany({ where: { tripId } });
    for (const { activities, ...day } of days) {
      await db.day.create({ data: { ...day, activities: { create: activities.map(({ dayId: _dayId, ...activity }) => ({ ...activity, ...marks(activity.id) })) } } });
    }
    await db.intercityLeg.deleteMany({ where: { tripId } });
    await db.intercityLeg.createMany({ data: legs });
    await db.trip.update({ where: { id: tripId }, data: fields });
    await db.tripRevision.delete({ where: { id: last.id } });
    await refreshTotals(db, tripId);
    return last.label;
  }, { timeout: 20_000 });
}

/** Runs an edit with an undo point before it and fresh totals after it. */
export async function edit<T>(tripId: string, label: string, change: (db: Db, loaded: LoadedTrip) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (db) => {
    // Lock the trip so two people editing at once do not overwrite each other's day.
    await db.$queryRaw`SELECT id FROM "Trip" WHERE id = ${tripId} FOR UPDATE`;
    await saveRevision(db, tripId, label);
    const result = await change(db, await loadTrip(tripId, db));
    await refreshTotals(db, tripId);
    return result;
  }, { timeout: 20_000 });
}

// ---------------------------------------------------------------- editing days

/** The change cannot be made to this plan. The message is shown to the traveller. */
export class EditError extends HttpError {
  constructor(message: string) {
    super(409, message);
  }
}

export function isAutomatic(row: Activity): boolean {
  return !row.isUserAdded && !row.placeId && (isMeal(row) || isBreak(row));
}

function stopFromRow(row: Activity, places: PlaceRecord[]): Stop {
  const place = places.find((p) => p.id === row.placeId);
  return {
    id: row.id,
    placeId: row.placeId,
    name: row.location,
    label: row.activity,
    type: row.type as Stop["type"],
    cost: row.cost,
    minutes: minutesOf(row),
    openingHours: row.openingHours,
    closedDays: place?.closedDays ?? [],
    indoor: row.weatherConstraint === "indoor",
    popularity: place?.popularity ?? null,
    point: row.lat !== null && row.lon !== null ? { lat: row.lat, lon: row.lon } : null,
    isLocked: row.isLocked,
    isUserAdded: row.isUserAdded,
  };
}

export const stopsOf = (day: DayRow, places: PlaceRecord[]) => day.activities.filter((row) => !isAutomatic(row)).map((row) => stopFromRow(row, places));

export function findDay(loaded: LoadedTrip, dayNumber: number): DayRow {
  const day = loaded.days.find((d) => d.dayNumber === dayNumber);
  if (!day) throw new EditError("That day is not part of this trip.");
  return day;
}

export function findStop(loaded: LoadedTrip, activityId: string): { day: DayRow; stops: Stop[]; index: number; row: Activity } {
  for (const day of loaded.days) {
    const row = day.activities.find((a) => a.id === activityId);
    if (!row) continue;
    const stops = stopsOf(day, loaded.destination?.places ?? []);
    const index = stops.findIndex((stop) => stop.id === activityId);
    if (index < 0) throw new EditError("Meals and breaks are set automatically.");
    return { day, stops, index, row };
  }
  throw new EditError("That stop is no longer in the plan.");
}

export async function setStops(db: Db, loaded: LoadedTrip, day: DayRow, stops: Stop[]): Promise<void> {
  // A stop moved here from another day already exists under that day.
  const arriving = stops.filter((stop) => !day.activities.some((a) => a.id === stop.id));
  const moved = await db.activity.findMany({ where: { id: { in: arriving.map((s) => s.id) } } });
  if (moved.length) await db.activity.updateMany({ where: { id: { in: moved.map((a) => a.id) } }, data: { dayId: day.id } });
  await writeDay(db, day.id, [...day.activities, ...moved], timeDay(stops, dayContext(loaded.frame, day.dayNumber)));
}

/** Times every day again, e.g. after the arrival time or walking limit changed. */
export async function retimeAll(db: Db, tripId: string): Promise<void> {
  const loaded = await loadTrip(tripId, db);
  for (const day of loaded.days) {
    await db.day.update({ where: { id: day.id }, data: { date: loaded.trip.startDate ? addDays(loaded.trip.startDate, day.dayNumber - 1) : "" } });
    await setStops(db, loaded, day, stopsOf(day, loaded.destination?.places ?? []));
  }
}

export function usedPlaceIds(loaded: LoadedTrip): Set<string> {
  return new Set(loaded.days.flatMap((d) => d.activities).flatMap((a) => (a.placeId ? [a.placeId] : [])));
}

/** Places that could go on this day: not used yet, open that weekday and right for the traveller. */
export function candidatesFor(loaded: LoadedTrip, day: DayRow): PlaceRecord[] {
  const used = usedPlaceIds(loaded);
  const date = loaded.trip.startDate ? addDays(loaded.trip.startDate, day.dayNumber - 1) : null;
  return (loaded.destination?.places ?? []).filter(
    (p) => !used.has(p.id) && !(date && p.closedDays.includes(weekdayOf(date))) && !(loaded.inputs.comfort.avoidStairs && p.manySteps)
  );
}

export async function regenerateDay(db: Db, loaded: LoadedTrip, dayNumber: number): Promise<void> {
  const day = findDay(loaded, dayNumber);
  const places = loaded.destination?.places ?? [];
  const done = new Set(day.activities.filter((a) => a.completedAt || a.bookingStatus === "booked").map((a) => a.id));
  // Everything the traveller chose or finished stays; the planner may only replace its own picks.
  const kept = stopsOf(day, places).map((stop) => ({ ...stop, isLocked: stop.isLocked || stop.isUserAdded || done.has(stop.id) })).filter((stop) => stop.isLocked);
  const target = Math.max(kept.length, sightsPerDay(loaded.inputs.pace, loaded.planType));
  const anchor = kept.find((stop) => stop.point)?.point ?? loaded.frame.center;
  const ranked = chooseByRules(candidatesFor(loaded, day), loaded.inputs, loaded.planType)
    .map((place, rank) => ({ place, order: rank * 0.6 + roadKm(anchor, place) }))
    .sort((a, b) => a.order - b.order)
    .map(({ place }) => place);
  if (!ranked.length) throw new EditError("There are no other places left to suggest for this day.");
  const { day: timed } = arrangeDay([...kept, ...ranked.slice(0, target - kept.length).map(stopFromPlace)], dayContext(loaded.frame, dayNumber));
  // Restore the real lock state: "kept" above also covers stops the traveller did not lock.
  for (const activity of timed.activities) activity.isLocked = day.activities.find((a) => a.id === activity.id)?.isLocked ?? false;
  await writeDay(db, day.id, day.activities, timed);
}

export interface SwapOption {
  placeId: string;
  name: string;
  category: string;
  distanceKm: number;
  /** Rupees for the whole group. Null when either price is unknown. */
  costChange: number | null;
  /** How much later (or earlier, if negative) the last stop of the day ends. */
  minutesChange: number;
  problems: number;
}

function toChecked(activity: PlanActivity): CheckedActivity {
  return activity;
}

function problemsOn(loaded: LoadedTrip, day: PlanDay): number {
  return checkPlan({ ...checkContext(loaded), days: [{ ...day, activities: day.activities.map(toChecked) }], costs: null, mustSee: [] }).filter((i) => i.level === "problem").length;
}

export function swapOptions(loaded: LoadedTrip, activityId: string, limit = 3, filter: (place: PlaceRecord) => boolean = () => true): SwapOption[] {
  const { day, stops, index, row } = findStop(loaded, activityId);
  const places = loaded.destination?.places ?? [];
  const category = places.find((p) => p.id === row.placeId)?.category;
  const ctx = dayContext(loaded.frame, day.dayNumber);
  const endOf = (d: PlanDay) => Math.max(0, ...d.activities.filter((a) => a.type !== "Food").map((a) => a.startMinutes + a.durationMinutes));
  const currentEnd = endOf(timeDay(stops, ctx));
  const from = row.lat !== null && row.lon !== null ? { lat: row.lat, lon: row.lon } : loaded.frame.center;
  return candidatesFor(loaded, day)
    .filter(filter)
    .map((place) => {
      const timed = timeDay(stops.map((stop, i) => (i === index ? stopFromPlace(place) : stop)), ctx);
      return {
        placeId: place.id,
        name: place.name,
        category: place.category,
        distanceKm: Math.round(haversineKm(from, place) * 10) / 10,
        costChange: place.fee === null || row.cost === null ? null : (place.fee - row.cost) * loaded.trip.travelersCount,
        minutesChange: endOf(timed) - currentEnd,
        problems: problemsOn(loaded, timed),
      };
    })
    .sort((a, b) => a.problems - b.problems || Number(b.category === category) - Number(a.category === category) || a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export async function swapStop(db: Db, loaded: LoadedTrip, activityId: string, placeId: string): Promise<void> {
  const { day, stops, index } = findStop(loaded, activityId);
  if (stops[index].isLocked) throw new EditError("Unlock this stop before swapping it.");
  const place = loaded.destination?.places.find((p) => p.id === placeId);
  if (!place) throw new EditError("That place is not on the list for this destination.");
  if (usedPlaceIds(loaded).has(placeId)) throw new EditError("That place is already in your plan.");
  await setStops(db, loaded, day, stops.map((stop, i) => (i === index ? stopFromPlace(place) : stop)));
}

// ---------------------------------------------------------------- costs and checks

export function readStay(trip: Trip): PlanStay | null {
  const raw = fromJson<any[]>(trip.hotelOptionsJson, [])[0];
  if (!raw || trip.hasStay) return null;
  if (raw.tier in STAY_TIERS) return raw as PlanStay;
  // Trips from the first version stored one invented hotel; only its price level is kept.
  const price = Number(raw.pricePerNight) || 0;
  const tier = (Object.keys(STAY_TIERS) as StayTier[]).find((t) => price <= STAY_TIERS[t].high) ?? "fiveStar";
  return stayFor(tier);
}

export function costsOf(loaded: LoadedTrip): CostSummary {
  const { trip, inputs, destination, planType } = loaded;
  return computeCosts({
    activities: loaded.days.flatMap((d) => d.activities).map((a) => ({
      type: a.type as PlanActivity["type"], cost: a.cost, placeId: a.placeId, isUserAdded: a.isUserAdded, transportFromPrevious: fromJson(a.transportFromPreviousJson, null),
    })),
    travelers: trip.travelersCount,
    rooms: trip.roomsCount,
    days: trip.durationDays,
    stay: readStay(trip),
    travelStyle: styleFor(planType, inputs.travelStyle),
    budget: trip.totalBudget,
    legs: loaded.legs.map(activeLeg),
    distanceKm: distanceBetween(trip.currentLocation, destination),
    publishedPlaceIds: new Set((destination?.places ?? []).filter((p) => p.feeStatus === "published").map((p) => p.id)),
  });
}

function checkContext(loaded: LoadedTrip) {
  const byId = new Map((loaded.destination?.places ?? []).map((p) => [p.id, p]));
  return {
    comfort: loaded.inputs.comfort,
    arrivalMinute: loaded.inputs.arrivalMinute,
    departureMinute: loaded.inputs.departureMinute,
    center: loaded.destination,
    closedDays: (id: string) => byId.get(id)?.closedDays ?? [],
    manySteps: (id: string) => byId.get(id)?.manySteps ?? null,
  };
}

export function issuesOf(loaded: LoadedTrip, costs: CostSummary): Issue[] {
  return checkPlan({
    ...checkContext(loaded),
    days: loaded.days.map((day) => ({
      dayNumber: day.dayNumber,
      date: loaded.trip.startDate ? addDays(loaded.trip.startDate, day.dayNumber - 1) : null,
      activities: day.activities.map((a) => ({
        id: a.id, type: a.type, location: a.location, placeId: a.placeId, startMinutes: startOf(a), durationMinutes: minutesOf(a), openingHours: a.openingHours,
        walkingDistanceMeters: a.walkingDistanceMeters, transportFromPrevious: fromJson(a.transportFromPreviousJson, null), lat: a.lat, lon: a.lon, isUserAdded: a.isUserAdded,
      })),
    })),
    costs,
    mustSee: loaded.inputs.mustSee,
  });
}

/** Keeps the figures used by the trip list in step with the plan. */
export async function refreshTotals(db: Db, tripId: string): Promise<void> {
  const loaded = await loadTrip(tripId, db);
  const costs = costsOf(loaded);
  const activities = loaded.days.flatMap((d) => d.activities);
  await db.trip.update({
    where: { id: tripId },
    data: {
      estimatedTotalCost: midpoint(costs),
      remainingBudget: loaded.trip.totalBudget - midpoint(costs),
      walkingDistanceKm: Math.round(activities.reduce((sum, a) => sum + (a.walkingDistanceMeters ?? 0), 0) / 100) / 10,
      attractionsCount: activities.filter((a) => a.type === "Sightseeing" || a.type === "Shopping").length,
    },
  });
}

export interface Saving {
  id: string;
  kind: "stay" | "swap";
  activityId: string | null;
  placeId: string | null;
  from: string;
  to: string;
  amount: number;
}

/** Real ways to spend less. Each one changes exactly one thing. */
export function savingsOf(loaded: LoadedTrip): Saving[] {
  const savings: Saving[] = [];
  const { trip } = loaded;
  const stay = readStay(trip);
  const nights = Math.max(0, trip.durationDays - 1);
  const cheaper = stay && !stay.isActualPrice ? cheaperTier(stay.tier) : null;
  if (stay && cheaper && nights) {
    const next = stayFor(cheaper);
    savings.push({ id: `stay:${cheaper}`, kind: "stay", activityId: null, placeId: null, from: stay.tier, to: cheaper, amount: ((stay.low + stay.high - next.low - next.high) / 2) * nights * trip.roomsCount });
  }
  const paid = loaded.days.flatMap((d) => d.activities).filter((a) => a.placeId && !a.isLocked && !a.completedAt && a.bookingStatus !== "booked" && (a.cost ?? 0) >= 50).sort((a, b) => b.cost! - a.cost!);
  const offered = new Set<string>();
  for (const activity of paid.slice(0, 3)) {
    const [option] = swapOptions(loaded, activity.id, 1, (p) => p.fee === 0 && !offered.has(p.id));
    if (!option || option.problems) continue;
    offered.add(option.placeId);
    savings.push({ id: `swap:${activity.id}:${option.placeId}`, kind: "swap", activityId: activity.id, placeId: option.placeId, from: activity.location, to: option.name, amount: activity.cost! * trip.travelersCount });
  }
  return savings;
}

// ---------------------------------------------------------------- reading

function serializeActivity(row: Activity, places: Map<string, PlaceRecord>) {
  const place = row.placeId ? places.get(row.placeId) : undefined;
  return {
    id: row.id,
    placeId: row.placeId,
    startMinutes: startOf(row),
    durationMinutes: minutesOf(row),
    activity: row.activity,
    location: row.location,
    cost: row.cost,
    type: row.type,
    walkingDistanceMeters: row.walkingDistanceMeters,
    expectedCrowd: row.expectedCrowd,
    openingHours: row.openingHours,
    indoor: row.weatherConstraint === "indoor",
    lat: row.lat,
    lon: row.lon,
    transportFromPrevious: fromJson<PlanActivity["transportFromPrevious"]>(row.transportFromPreviousJson, null),
    isLocked: row.isLocked,
    isUserAdded: row.isUserAdded,
    isAutomatic: isAutomatic(row),
    completedAt: row.completedAt,
    isBooked: row.bookingStatus === "booked",
    bookingReference: row.bookingStatus === "booked" ? row.bookingId : null,
    place: place && {
      category: place.category, manySteps: place.manySteps, closedDays: place.closedDays, hoursStatus: place.hoursStatus, feeStatus: place.feeStatus,
      feeUrl: place.feeUrl ?? null, source: place.source, sourceUrl: place.sourceUrl ?? null, checkedAt: place.checkedAt,
    },
  };
}

function serializeLeg(leg: IntercityLeg) {
  const { backupJson, tripId: _tripId, ...rest } = leg;
  return { ...rest, backup: fromJson<LegTimes | null>(backupJson, null) };
}

const NO_HEALTH_DETAILS = { allergies: "", reminders: [] as string[] };

/** Everything a trip member sees. */
export async function serializeTrip(id: string, role: string) {
  const loaded = await loadTrip(id);
  const { trip, days, legs, destination, inputs } = loaded;
  const places = new Map((destination?.places ?? []).map((p) => [p.id, p]));
  const costs = costsOf(loaded);
  const [alerts, revision] = await Promise.all([
    prisma.alert.findMany({ where: { tripId: id, source: { not: null }, isApplied: false }, orderBy: [{ dayNumber: "asc" }, { timestamp: "desc" }] }),
    prisma.tripRevision.findFirst({ where: { tripId: id }, orderBy: { createdAt: "desc" }, select: { label: true } }),
  ]);
  const alternatives = trip.planSource === "legacy" ? [] : fromJson<GeneratedPlan[]>(trip.alternativePlansJson, []);
  return {
    id: trip.id,
    role,
    currentLocation: trip.currentLocation,
    destination: trip.destination,
    place: destination && { name: destination.name, lat: destination.lat, lon: destination.lon, source: destination.source, sourceUrl: destination.sourceUrl ?? null },
    startDate: trip.startDate,
    durationDays: trip.durationDays,
    travelersCount: trip.travelersCount,
    roomsCount: trip.roomsCount,
    totalBudget: trip.totalBudget,
    hasStay: trip.hasStay,
    travelStyle: inputs.travelStyle,
    interests: inputs.interests,
    pace: inputs.pace,
    wakeTimePreference: inputs.wakeTimePreference,
    arrivalTime: trip.arrivalTime,
    departureTime: trip.departureTime,
    mustSee: inputs.mustSee,
    safetyFlag: trip.safetyFlag,
    // Health details stay with the person who typed them in.
    comfort: role === "owner" ? comfortOf(trip) : { ...comfortOf(trip), ...NO_HEALTH_DETAILS },
    planType: trip.planType,
    planName: trip.planName,
    planSource: trip.planSource,
    pros: fromJson<string[]>(trip.prosJson, []),
    cons: fromJson<string[]>(trip.consJson, []),
    walkingDistanceKm: trip.walkingDistanceKm,
    stay: readStay(trip),
    costs,
    savings: savingsOf(loaded),
    issues: issuesOf(loaded, costs),
    undoLabel: revision?.label ?? null,
    weather: fromJson<TripWeather | null>(trip.weatherJson, null),
    legs: legs.map(serializeLeg),
    alternativePlans: alternatives.map((plan) => ({
      planType: plan.planType, planName: plan.planName, estimatedTotalCost: plan.estimatedTotalCost, attractionsCount: plan.attractionsCount, walkingDistanceKm: plan.walkingDistanceKm,
      issueCount: plan.issueCount, pros: plan.pros, cons: plan.cons,
      days: plan.dayByDay.map((d) => ({ dayNumber: d.dayNumber, places: d.activities.filter((a) => a.placeId).map((a) => ({ placeId: a.placeId, name: a.location, cost: a.cost })) })),
    })),
    alerts: alerts.map(({ tripId: _tripId, ...alert }) => ({ ...alert, alternativeName: alert.alternativePlaceId ? places.get(alert.alternativePlaceId)?.name ?? null : null })),
    days: days.map((day) => ({
      dayNumber: day.dayNumber,
      date: trip.startDate ? addDays(trip.startDate, day.dayNumber - 1) : null,
      activities: day.activities.map((a) => serializeActivity(a, places)),
    })),
  };
}

export type SerializedTrip = Awaited<ReturnType<typeof serializeTrip>>;

/** What anyone with a share link sees: the plan, without money, needs, bookings or people. */
export function publicView(trip: SerializedTrip) {
  return {
    currentLocation: trip.currentLocation,
    destination: trip.destination,
    place: trip.place,
    startDate: trip.startDate,
    durationDays: trip.durationDays,
    planName: trip.planName,
    days: trip.days.map((day) => ({
      ...day,
      activities: day.activities.map(({ id, placeId, startMinutes, durationMinutes, activity, location, type, openingHours, lat, lon, transportFromPrevious, place }) => ({
        id, placeId, startMinutes, durationMinutes, activity, location, type, openingHours, lat, lon,
        transportFromPrevious: transportFromPrevious && { mode: transportFromPrevious.mode, distanceKm: transportFromPrevious.distanceKm, estMinutes: transportFromPrevious.estMinutes },
        place: place && { source: place.source, sourceUrl: place.sourceUrl, checkedAt: place.checkedAt, hoursStatus: place.hoursStatus },
      })),
    })),
  };
}
