import type { PublicTrip } from "../lib/types";

/**
 * Day 1 of a plan that the app made, without changes, for the landing page: Delhi to Jaipur, 3 days,
 * 4 people, 3-star hotel, relaxed, history, budget ₹50,000. Make it again if the planning changes.
 */
const place = { source: "Travel Saathi list", sourceUrl: null, checkedAt: null, hoursStatus: "typical" as const };
const meal = { placeId: null, type: "Food", openingHours: null, transportFromPrevious: null, place: undefined };

export const SAMPLE_DAY: PublicTrip["days"][number] = {
  dayNumber: 1,
  date: null,
  activities: [
    { ...meal, id: "breakfast", startMinutes: 510, durationMinutes: 40, activity: "Breakfast", location: "Near your stay, Jaipur", lat: 26.9239, lon: 75.8267 },
    { id: "amber", placeId: "jai-amber", startMinutes: 585, durationMinutes: 150, activity: "Visit Amber Fort", location: "Amber Fort", type: "Sightseeing", openingHours: "08:00-17:30", lat: 26.9855, lon: 75.8513, transportFromPrevious: { mode: "Cab", distanceKm: 10.2, estMinutes: 30 }, place },
    { ...meal, id: "lunch", startMinutes: 750, durationMinutes: 60, activity: "Lunch", location: "Near your last stop, Jaipur", lat: 26.9855, lon: 75.8513 },
    { id: "jaigarh", placeId: "jai-jaigarh", startMinutes: 827, durationMinutes: 75, activity: "Visit Jaigarh Fort", location: "Jaigarh Fort", type: "Sightseeing", openingHours: "09:00-16:30", lat: 26.9851, lon: 75.8456, transportFromPrevious: { mode: "Walk", distanceKm: 0.79, estMinutes: 12 }, place },
  ],
};

export const SAMPLE_COSTS = {
  budget: 50000, low: 19719, high: 47049,
  lines: [["stay", 8000, 16800], ["food", 5400, 10800], ["shopping", 896, 7238], ["intercity", 1447, 5307], ["spare", 896, 3619], ["tickets", 2800, 2800], ["local", 280, 485]],
} as const;
