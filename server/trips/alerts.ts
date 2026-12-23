import type { Prisma } from "@prisma/client";
import { prisma, fromJson, toJson } from "../db.js";
import { addDays, daysBetween, todayInIndia } from "../../shared/dates.js";
import { findCurated, normaliseName } from "../places/index.js";
import { CURATED_DESTINATIONS } from "../places/curated.js";
import { loadTrip, swapOptions, type LoadedTrip } from "./service.js";

/**
 * Real forecasts and official warnings. If a source cannot be reached the app says so; it
 * never fills the gap with an invented value.
 */

const WEATHER_URL = process.env.OPEN_METEO_URL || "https://api.open-meteo.com/v1/forecast";
const SACHET_RSS = "https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml";
const SACHET_ALERT = "https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=";
const FORECAST_DAYS = 16;
const REFRESH_AFTER_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;

export const weatherEnabled = () => process.env.WEATHER_ENABLED !== "false";
// SACHET publishes no reuse licence, so it stays off until the operator has permission.
export const sachetEnabled = () => process.env.SACHET_ENABLED === "true";

export interface DayWeather {
  date: string;
  maxC: number;
  minC: number;
  rainMm: number;
  code: number;
}
export interface TripWeather {
  fetchedAt: string;
  source: string;
  sourceUrl: string;
  days: DayWeather[];
}

export type Hazard = "storm" | "rain" | "heat";

/** Heavy rain starts at 64.5 mm a day for the India Meteorological Department; 30 mm already spoils an outdoor visit. */
export function hazardOf(day: DayWeather): Hazard | null {
  if (day.code >= 95) return "storm";
  if (day.rainMm >= 30) return "rain";
  if (day.maxC >= 42) return "heat";
  return null;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.text();
}

export function readForecast(body: any): DayWeather[] {
  const daily = body?.daily;
  if (!Array.isArray(daily?.time)) throw new Error("Unexpected forecast format");
  return daily.time
    .map((date: string, i: number) => ({ date, maxC: daily.temperature_2m_max?.[i], minC: daily.temperature_2m_min?.[i], rainMm: daily.precipitation_sum?.[i], code: daily.weather_code?.[i] }))
    .filter((d: DayWeather) => [d.maxC, d.minC, d.rainMm, d.code].every((v) => typeof v === "number"));
}

async function fetchForecast(lat: number, lon: number): Promise<DayWeather[]> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(2), longitude: lon.toFixed(2), daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum", timezone: "Asia/Kolkata", forecast_days: String(FORECAST_DAYS),
  });
  if (process.env.OPEN_METEO_API_KEY) params.set("apikey", process.env.OPEN_METEO_API_KEY);
  return readForecast(JSON.parse(await fetchText(`${WEATHER_URL}?${params}`)));
}

const xmlText = (xml: string, tag: string) =>
  (xml.match(new RegExp(`<(?:\\w+:)?${tag}[^>]*>([\\s\\S]*?)</(?:\\w+:)?${tag}>`))?.[1] ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, "&").trim();

export interface OfficialWarning {
  id: string;
  message: string;
  severity: string;
  from: Date | null;
  until: Date | null;
  url: string;
}

/** Feed items whose text names the destination. */
export function matchFeed(rss: string, names: string[]): { id: string; title: string }[] {
  // The address ends in .xml, but on 23 December 2026 it answered with a web page of links.
  const items = [
    ...[...rss.matchAll(/<item\b[\s\S]*?<\/item>/g)].map(([item]) => ({ title: xmlText(item, "title"), link: xmlText(item, "link") })),
    ...[...rss.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(([, link, title]) => ({ title: title.trim(), link })),
  ];
  return items.flatMap(({ title, link }) => {
    const id = link.match(/identifier=([\w.-]+)/)?.[1];
    const words = ` ${normaliseName(title)} `;
    return id && names.some((name) => words.includes(` ${name} `)) ? [{ id, title }] : [];
  });
}

export function readWarning(cap: string, id: string, title: string): OfficialWarning {
  const date = (tag: string) => {
    const parsed = new Date(xmlText(cap, tag));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  return { id, message: xmlText(cap, "headline") || title, severity: xmlText(cap, "severity") || "Unknown", from: date("onset") ?? date("effective"), until: date("expires"), url: SACHET_ALERT + id };
}

async function fetchWarnings(destination: string): Promise<OfficialWarning[]> {
  const curated = findCurated(destination);
  const names = CURATED_DESTINATIONS.find((d) => d.key === curated?.key)?.aliases ?? [normaliseName(destination)];
  const items = matchFeed(await fetchText(SACHET_RSS), names).slice(0, 5);
  return Promise.all(items.map(async ({ id, title }) => readWarning(await fetchText(SACHET_ALERT + id), id, title)));
}

async function writeWeatherAlerts(tripId: string, days: DayWeather[], fetchedAt: Date): Promise<void> {
  await prisma.$transaction(async (db) => {
    // One at a time per trip, so two people opening it together do not get every warning twice.
    await db.$queryRaw`SELECT id FROM "Trip" WHERE id = ${tripId} FOR UPDATE`;
    await replaceWeatherAlerts(db, await loadTrip(tripId, db), days, fetchedAt);
  }, { timeout: 20_000 });
}

async function replaceWeatherAlerts(db: Prisma.TransactionClient, loaded: LoadedTrip, days: DayWeather[], fetchedAt: Date): Promise<void> {
  const { trip } = loaded;
  const dismissed = new Set((await db.alert.findMany({ where: { tripId: trip.id, isApplied: true }, select: { externalId: true } })).map((a) => a.externalId));
  // Old warnings go first, so a passed storm cannot look current.
  await db.alert.deleteMany({ where: { tripId: trip.id, isApplied: false, type: "Weather" } });
  for (const day of loaded.days) {
    const date = addDays(trip.startDate!, day.dayNumber - 1);
    const weather = days.find((d) => d.date === date);
    const hazard = weather && hazardOf(weather);
    if (!weather || !hazard) continue;
    for (const stop of day.activities.filter((a) => (a.type === "Sightseeing" || a.type === "Shopping") && a.weatherConstraint === "outdoor" && !a.completedAt)) {
      const externalId = `weather:${date}:${hazard}:${stop.id}`;
      if (dismissed.has(externalId)) continue;
      const [option] = stop.isLocked ? [] : swapOptions(loaded, stop.id, 1, (p) => p.indoor);
      await db.alert.create({
        data: {
          tripId: trip.id, type: "Weather", severity: hazard === "storm" ? "Warning" : "Info", message: hazard, affectedActivityId: stop.id, suggestedAlternative: stop.location,
          alternativePlaceId: option && !option.problems ? option.placeId : null, source: "Open-Meteo", sourceUrl: "https://open-meteo.com/", dayNumber: day.dayNumber,
          validFrom: new Date(`${date}T00:00:00+05:30`), validUntil: new Date(`${date}T23:59:59+05:30`), fetchedAt, externalId,
        },
      });
    }
  }
}

async function refreshWarnings(tripId: string, destination: string): Promise<void> {
  const warnings = await fetchWarnings(destination);
  const dismissed = new Set((await prisma.alert.findMany({ where: { tripId, isApplied: true }, select: { externalId: true } })).map((a) => a.externalId));
  await prisma.alert.deleteMany({ where: { tripId, isApplied: false, type: "Official" } });
  const now = new Date();
  const current = warnings.filter((w) => !(w.until && w.until < now) && !dismissed.has(`sachet:${w.id}`));
  await prisma.alert.createMany({
    data: current.map((w) => ({
      tripId, type: "Official", severity: w.severity, message: w.message, source: "NDMA SACHET", sourceUrl: w.url, validFrom: w.from, validUntil: w.until, fetchedAt: now, externalId: `sachet:${w.id}`,
    })),
  });
}

/** Updates forecast and warnings, at most once an hour. False means no live data was available. */
export async function refreshWeather(tripId: string): Promise<boolean> {
  const loaded = await loadTrip(tripId);
  const { trip, frame } = loaded;
  if (!weatherEnabled() || !trip.startDate || !loaded.destination) return false;
  const today = todayInIndia();
  const lastDay = addDays(trip.startDate, trip.durationDays - 1);
  if (lastDay < today || daysBetween(today, trip.startDate) >= FORECAST_DAYS) return false;

  const previous = fromJson<TripWeather | null>(trip.weatherJson, null);
  const isFresh = previous !== null && Date.now() - Date.parse(previous.fetchedAt) < REFRESH_AFTER_MS;
  try {
    if (sachetEnabled() && !isFresh) await refreshWarnings(tripId, trip.destination);
  } catch (err) {
    console.error("[alerts] Official warnings are unavailable:", err);
  }
  if (isFresh) {
    // The plan may have changed since the last forecast.
    await writeWeatherAlerts(tripId, previous.days, new Date(previous.fetchedAt));
    return true;
  }
  try {
    const fetchedAt = new Date();
    const days = (await fetchForecast(frame.center.lat, frame.center.lon)).filter((d) => d.date >= trip.startDate! && d.date <= lastDay);
    await prisma.trip.update({ where: { id: tripId }, data: { weatherJson: toJson({ fetchedAt: fetchedAt.toISOString(), source: "Open-Meteo", sourceUrl: "https://open-meteo.com/", days } satisfies TripWeather) } });
    await writeWeatherAlerts(tripId, days, fetchedAt);
    return true;
  } catch (err) {
    console.error("[alerts] The forecast is unavailable:", err);
    await prisma.trip.update({ where: { id: tripId }, data: { weatherJson: "null" } });
    await prisma.alert.deleteMany({ where: { tripId, isApplied: false, type: "Weather" } });
    return false;
  }
}
