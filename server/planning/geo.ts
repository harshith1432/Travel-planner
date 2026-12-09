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

/** Index of the point closest to a reference location (e.g. a city centroid). */
export function closestIndexTo<T extends LatLon>(points: T[], ref: LatLon): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  points.forEach((p, i) => {
    const d = haversineKm(p, ref);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  });
  return bestIdx;
}

/**
 * Greedy nearest-neighbor ordering of points. Starts from the point closest to `ref`
 * when given (avoids anchoring the tour on a geographic outlier), otherwise the first element.
 */
export function nearestNeighborOrder<T extends LatLon>(points: T[], ref?: LatLon): T[] {
  if (points.length <= 2) return [...points];
  const remaining = [...points];
  const startIdx = ref ? closestIndexTo(remaining, ref) : 0;
  const ordered: T[] = [remaining.splice(startIdx, 1)[0]];
  while (remaining.length) {
    const current = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }
  return ordered;
}

export function buildTransportLeg(distanceKm: number, afterDark: boolean, safetyFlag: boolean, mobilityConstraint: string): TransportLeg {
  const needsCab = distanceKm > 8 || (safetyFlag && afterDark) || mobilityConstraint === "Limited walking" || mobilityConstraint === "Traveling with elderly";

  if (!needsCab && distanceKm < 1.2) {
    const minutes = Math.round((distanceKm / 4.5) * 60 * 1.15);
    return { mode: "Walk", distanceKm: round1(distanceKm), estMinutes: Math.max(3, minutes), estCost: 0 };
  }

  if (!needsCab && distanceKm <= 8) {
    const minutes = Math.round((distanceKm / 20) * 60 * 1.18);
    const cost = Math.round(15 + distanceKm * 8);
    return { mode: distanceKm <= 3 ? "Auto" : "Metro", distanceKm: round1(distanceKm), estMinutes: Math.max(5, minutes), estCost: cost };
  }

  const minutes = Math.round((distanceKm / 25) * 60 * 1.2);
  const cost = Math.round(50 + distanceKm * 14);
  return { mode: "Cab", distanceKm: round1(distanceKm), estMinutes: Math.max(10, minutes), estCost: cost };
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

export function parseOpeningHours(range: string | undefined): { openMin: number; closeMin: number } | null {
  if (!range) return null;
  const match = range.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
  if (!match) return null;
  const [, oh, om, ch, cm] = match;
  return { openMin: parseInt(oh, 10) * 60 + parseInt(om, 10), closeMin: parseInt(ch, 10) * 60 + parseInt(cm, 10) };
}
