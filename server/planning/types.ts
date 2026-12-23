import type { FactStatus } from "../places/types.js";

export type LegMode = "Walk" | "Auto" | "Metro" | "Cab";

export interface TransportLeg {
  mode: LegMode;
  distanceKm: number;
  estMinutes: number;
  /** Per vehicle for Auto and Cab, per person for Metro. */
  estCost: number;
}

export type ActivityType = "Food" | "Sightseeing" | "Shopping" | "Transport" | "Hotel" | "Leisure";

export interface PlanActivity {
  id: string;
  placeId: string | null;
  time: string;
  startMinutes: number;
  durationMinutes: number;
  duration: string;
  activity: string;
  location: string;
  /** Rupees per person. Null when the price is not known. */
  cost: number | null;
  type: ActivityType;
  walkingDistanceMeters: number;
  expectedCrowd: "Low" | "Medium" | "High" | null;
  openingHours: string | null;
  indoor: boolean;
  lat: number | null;
  lon: number | null;
  transportFromPrevious: TransportLeg | null;
  bufferMinutesAfter: number;
  isLocked: boolean;
  isUserAdded: boolean;
}

export interface PlanDay {
  dayNumber: number;
  title: string;
  /** "YYYY-MM-DD", or null while the trip has no dates. */
  date: string | null;
  activities: PlanActivity[];
}

export type StayTier = "dharamshala" | "budget" | "homestay" | "threeStar" | "fourStar" | "fiveStar";

export interface PlanStay {
  tier: StayTier;
  /** Rupees per room per night. */
  low: number;
  high: number;
  /** Filled in once the traveller chooses a real place to stay. */
  name: string | null;
  isActualPrice: boolean;
}

export type PlanType = "A" | "B" | "C" | "D" | "E";

export interface GeneratedPlan {
  planType: PlanType;
  planName: string;
  dayByDay: PlanDay[];
  stay: PlanStay | null;
  walkingDistanceKm: number;
  attractionsCount: number;
  pros: string[];
  cons: string[];
  /** Middle of the estimated range, for lists and comparison. */
  estimatedTotalCost: number;
  issueCount: number;
}

export interface Comfort {
  /** Longest single walk in metres, or null for no limit. */
  maxWalkMeters: number | null;
  avoidStairs: boolean;
  restAfterLunch: boolean;
  /** Offer a break at least this often, in minutes. */
  breakEveryMinutes: number | null;
  /** "HH:MM" times to keep free, e.g. for medicine. */
  reminders: string[];
  diet: "Any" | "Vegetarian" | "Vegan" | "Jain" | "Halal";
  /** Shown as a reminder on meals. The app never claims that food is safe. */
  allergies: string;
}

export const DEFAULT_COMFORT: Comfort = {
  maxWalkMeters: null,
  avoidStairs: false,
  restAfterLunch: false,
  breakEveryMinutes: null,
  reminders: [],
  diet: "Any",
  allergies: "",
};

export interface PlanningInputs {
  currentLocation: string;
  destination: string;
  budget: number;
  durationDays: number;
  startDate: string | null;
  travelersCount: number;
  roomsCount: number;
  hasStay: boolean;
  travelStyle: string;
  hotelPreference: string;
  interests: string[];
  pace: "Relaxed" | "Moderate" | "Packed";
  wakeTimePreference: "Early" | "Standard" | "Late";
  /** Minutes after midnight at the start of day 1. */
  arrivalMinute: number | null;
  departureMinute: number | null;
  mustSee: string[];
  niceToSee: string[];
  safetyFlag: boolean;
  indoorOutdoorTolerance: string;
  comfort: Comfort;
}

export type { FactStatus };
