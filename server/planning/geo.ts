import type { TransportLeg } from "./types.js";

export interface LatLon {
  lat: number;
  lon: number;
}

export function haversineKm(a: LatLon, b: LatLon): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Roads are longer than a straight line; one study measured straight lines about 30% short. */
const ROAD_FACTOR = 1.4;
/** Beyond this, travellers take a vehicle even with no walking limit set. */
const DEFAULT_MAX_WALK_KM = 1.2;

export function roadKm(a: LatLon, b: LatLon): number {
  return haversineKm(a, b) * ROAD_FACTOR;
}

export interface LegOptions {
  afterDark: boolean;
  safetyFlag: boolean;
  maxWalkMeters: number | null;
}

/** An estimated way to cover `distanceKm` by road. Fares are rough city averages, not quotes. */
export function buildTransportLeg(distanceKm: number, { afterDark, safetyFlag, maxWalkMeters }: LegOptions): TransportLeg {
  const maxWalkKm = maxWalkMeters === null ? DEFAULT_MAX_WALK_KM : Math.min(DEFAULT_MAX_WALK_KM, maxWalkMeters / 1000);
  const km = round1(distanceKm);
  const cabOnly = safetyFlag && afterDark;

  if (!cabOnly && distanceKm <= maxWalkKm) {
    return { mode: "Walk", distanceKm: Math.round(distanceKm * 100) / 100, estMinutes: Math.max(3, Math.round((distanceKm / 4) * 60)), estCost: 0 };
  }
  if (!cabOnly && distanceKm <= 8) {
    return { mode: "Auto", distanceKm: km, estMinutes: Math.max(6, Math.round((distanceKm / 18) * 60) + 4), estCost: Math.round(30 + distanceKm * 15) };
  }
  // Long hops are mostly highway, short ones city traffic.
  const speed = distanceKm > 25 ? 40 : 25;
  return { mode: "Cab", distanceKm: km, estMinutes: Math.max(10, Math.round((distanceKm / speed) * 60) + 6), estCost: Math.round(60 + distanceKm * 18) };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function timeToMinutes(time: string): number {
  const match = time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!match) return 8 * 60;
  let [, hStr, mStr, period] = match;
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (period) {
    const p = period.toUpperCase();
    if (p === "PM" && h !== 12) h += 12;
    if (p === "AM" && h === 12) h = 0;
  }
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  let h = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h >= 12 ? "PM" : "AM";
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export function parseOpeningHours(range: string | null | undefined): { openMin: number; closeMin: number } | null {
  if (!range) return null;
  const match = range.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
  if (!match) return null;
  const [, oh, om, ch, cm] = match;
  return { openMin: parseInt(oh, 10) * 60 + parseInt(om, 10), closeMin: parseInt(ch, 10) * 60 + parseInt(cm, 10) };
}

/** Reads both "2 hours" and "45 mins". */
export function parseDuration(duration: string): number {
  const hours = duration.match(/([\d.]+)\s*h/i);
  const minutes = duration.match(/([\d.]+)\s*m/i);
  const total = (hours ? parseFloat(hours[1]) * 60 : 0) + (minutes ? parseFloat(minutes[1]) : 0);
  return total > 0 ? Math.round(total) : 60;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ") || "0 min";
}
