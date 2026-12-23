import { addDays } from "../../shared/dates";

/** Links to other services. Each opens a search or a route; none of them books anything. */

type Point = { lat: number; lon: number };
export const isPoint = (p: { lat: number | null; lon: number | null } | null | undefined): p is Point => !!p && p.lat !== null && p.lon !== null;

const url = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params)}`;

export const mapSearch = (query: string) => url("https://www.google.com/maps/search/", { api: "1", query });

export function directions(to: Point, mode: string | undefined, from?: Point | null): string {
  const travelmode = mode === "Walk" ? "walking" : mode === "Metro" ? "transit" : "driving";
  return url("https://www.google.com/maps/dir/", { api: "1", destination: `${to.lat},${to.lon}`, travelmode, ...(from ? { origin: `${from.lat},${from.lon}` } : {}) });
}

const DIET_WORDS: Record<string, string> = { Any: "", Vegetarian: "pure veg ", Vegan: "vegan ", Jain: "jain food ", Halal: "halal " };
export const foodSearch = (diet: string, near: string) => mapSearch(`${DIET_WORDS[diet] ?? ""}restaurant near ${near}`);

/** A hotel search with the trip's own dates and number of people. */
export function staySearch(trip: { destination: string; startDate: string | null; durationDays: number; travelersCount: number; roomsCount: number }): string {
  const dates: Record<string, string> = trip.startDate ? { checkin: trip.startDate, checkout: addDays(trip.startDate, Math.max(1, trip.durationDays - 1)) } : {};
  return url("https://www.booking.com/searchresults.html", { ss: trip.destination, ...dates, group_adults: String(trip.travelersCount), no_rooms: String(trip.roomsCount) });
}

export const whatsApp = (text: string) => url("https://wa.me/", { text });
export const RAIL_ENQUIRY = "https://enquiry.indianrail.gov.in/";
export const RAIL_BOOKING = "https://www.irctc.co.in/";
