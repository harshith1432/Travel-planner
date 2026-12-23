import type { IntercityLeg, Trip } from "@prisma/client";
import { z } from "zod";
import { fromJson } from "../db.js";
import { daysBetween, isDate, todayInIndia } from "../../shared/dates.js";
import { DEFAULT_COMFORT, type Comfort, type PlanningInputs } from "../planning/types.js";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30.");
const date = z.string().refine(isDate, "Use a real date.");
const names = z.array(z.string().trim().min(1).max(80)).max(20);

export const comfortSchema = z.object({
  maxWalkMeters: z.number().int().min(50).max(5000).nullable(),
  avoidStairs: z.boolean(),
  restAfterLunch: z.boolean(),
  breakEveryMinutes: z.number().int().min(45).max(360).nullable(),
  reminders: z.array(time).max(6),
  diet: z.enum(["Any", "Vegetarian", "Vegan", "Jain", "Halal"]),
  allergies: z.string().trim().max(200),
});

export const tripSchema = z.object({
  currentLocation: z.string().trim().min(1, "Enter where you start from.").max(80),
  destination: z.string().trim().min(1, "Enter where you want to go.").max(80),
  startDate: date.refine((d) => d >= todayInIndia(), "Choose today or a later date.").nullish(),
  durationDays: z.number().int().min(1).max(30),
  travelersCount: z.number().int().min(1).max(30),
  roomsCount: z.number().int().min(1).max(20).optional(),
  budget: z.number().min(500, "Enter at least ₹500.").max(10_000_000),
  hasStay: z.boolean().default(false),
  travelStyle: z.enum(["Budget", "Balanced", "Luxury"]).default("Balanced"),
  hotelPreference: z.enum(["No Preference", "Dharamshala", "Budget Hotel", "Homestay", "3 Star", "4 Star", "5 Star"]).default("No Preference"),
  pace: z.enum(["Relaxed", "Moderate", "Packed"]).default("Moderate"),
  wakeTimePreference: z.enum(["Early", "Standard", "Late"]).default("Standard"),
  indoorOutdoorTolerance: z.enum(["No Preference", "Prefer indoor", "Prefer outdoor"]).default("No Preference"),
  arrivalTime: time.nullish(),
  departureTime: time.nullish(),
  interests: names.default([]),
  mustSee: names.default([]),
  niceToSee: names.default([]),
  safetyFlag: z.boolean().default(false),
  comfort: comfortSchema.partial().default({}),
});

export type TripForm = z.infer<typeof tripSchema>;

const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

/** Two people share a room unless the traveller says otherwise. */
export const defaultRooms = (travelers: number) => Math.ceil(travelers / 2);

export function inputsFromForm(form: TripForm): PlanningInputs {
  return {
    currentLocation: form.currentLocation,
    destination: form.destination,
    budget: form.budget,
    durationDays: form.durationDays,
    startDate: form.startDate ?? null,
    travelersCount: form.travelersCount,
    roomsCount: form.roomsCount ?? defaultRooms(form.travelersCount),
    hasStay: form.hasStay,
    travelStyle: form.travelStyle,
    hotelPreference: form.hotelPreference,
    interests: form.interests,
    pace: form.pace,
    wakeTimePreference: form.wakeTimePreference,
    arrivalMinute: form.arrivalTime ? toMinutes(form.arrivalTime) : null,
    departureMinute: form.departureTime ? (form.durationDays - 1) * 1440 + toMinutes(form.departureTime) : null,
    mustSee: form.mustSee,
    niceToSee: form.niceToSee,
    safetyFlag: form.safetyFlag,
    indoorOutdoorTolerance: form.indoorOutdoorTolerance,
    comfort: { ...DEFAULT_COMFORT, ...form.comfort },
  };
}

export interface LegTimes {
  mode: string;
  number: string;
  departAt: string | null;
  arriveAt: string | null;
  cost: number;
}

/** The leg people will really take: the backup once they have switched to it. */
export function activeLeg(leg: IntercityLeg): LegTimes {
  const backup = fromJson<LegTimes | null>(leg.backupJson, null);
  return leg.usingBackup && backup ? backup : leg;
}

/** Minutes after midnight at the start of day 1. Without a trip date only the clock time counts. */
function legMinute(at: string | null, trip: Trip, fallbackDay: number): number | null {
  if (!at) return null;
  const day = trip.startDate ? daysBetween(trip.startDate, at.slice(0, 10)) : fallbackDay;
  return day * 1440 + toMinutes(at.slice(11, 16));
}

export function comfortOf(trip: Trip): Comfort {
  return { ...DEFAULT_COMFORT, ...fromJson<Partial<Comfort>>(trip.comfortJson, {}) };
}

export function inputsFromTrip(trip: Trip, legs: IntercityLeg[]): PlanningInputs {
  const lastDay = trip.durationDays - 1;
  const outbound = legs.find((leg) => leg.direction === "outbound");
  const inbound = legs.find((leg) => leg.direction === "return");
  const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T) => (allowed.includes(value as T) ? (value as T) : fallback);
  return {
    currentLocation: trip.currentLocation,
    destination: trip.destination,
    budget: trip.totalBudget,
    durationDays: trip.durationDays,
    startDate: trip.startDate,
    travelersCount: trip.travelersCount,
    roomsCount: trip.roomsCount,
    hasStay: trip.hasStay,
    travelStyle: oneOf(trip.travelStyle, ["Budget", "Balanced", "Luxury"], "Balanced"),
    hotelPreference: trip.hotelPreference,
    interests: fromJson<string[]>(trip.interestsJson, []),
    pace: oneOf(trip.pace, ["Relaxed", "Moderate", "Packed"] as const, "Moderate"),
    wakeTimePreference: oneOf(trip.wakeTimePreference, ["Early", "Standard", "Late"] as const, "Standard"),
    arrivalMinute: (outbound && legMinute(activeLeg(outbound).arriveAt, trip, 0)) ?? (trip.arrivalTime ? toMinutes(trip.arrivalTime) : null),
    departureMinute: (inbound && legMinute(activeLeg(inbound).departAt, trip, lastDay)) ?? (trip.departureTime ? lastDay * 1440 + toMinutes(trip.departureTime) : null),
    mustSee: fromJson<string[]>(trip.mustSeeJson, []),
    niceToSee: fromJson<string[]>(trip.niceToSeeJson, []),
    safetyFlag: trip.safetyFlag,
    indoorOutdoorTolerance: trip.indoorOutdoorTolerance,
    comfort: comfortOf(trip),
  };
}
