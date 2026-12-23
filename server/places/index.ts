import { prisma, toJson, fromJson } from "../db.js";
import { CITY_POSITIONS, CURATED_DESTINATIONS } from "./curated.js";
import { lookupOnWikidata } from "./wikidata.js";
import type { DestinationData, PlaceRecord } from "./types.js";

export type { DestinationData, DestinationInfo, PlaceRecord } from "./types.js";

const REFRESH_AFTER_MS = 90 * 24 * 60 * 60 * 1000;

export function normaliseName(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** True when `alias` appears in `text` as whole words, so "Goalpara" is not taken for "Goa". */
function hasWords(text: string, alias: string): boolean {
  return ` ${text} `.includes(` ${alias} `);
}

export function findCurated(name: string): DestinationData | null {
  const wanted = normaliseName(name);
  return CURATED_DESTINATIONS.find((d) => d.aliases.some((alias) => hasWords(wanted, alias))) ?? null;
}

/** Position of a town, for distance estimates. Null when it is not known. */
export function findCityPosition(name: string): { lat: number; lon: number } | null {
  const curated = findCurated(name);
  if (curated) return { lat: curated.lat, lon: curated.lon };
  const wanted = normaliseName(name);
  const hit = Object.entries(CITY_POSITIONS).find(([city]) => hasWords(wanted, city));
  return hit ? { lat: hit[1][0], lon: hit[1][1] } : null;
}

async function readStored(key: string): Promise<{ data: DestinationData; fetchedAt: Date } | null> {
  const row = await prisma.destination.findUnique({ where: { id: key }, include: { places: true } });
  if (!row) return null;
  return {
    fetchedAt: row.fetchedAt,
    data: {
      key: row.id,
      name: row.name,
      lat: row.lat,
      lon: row.lon,
      source: row.source,
      sourceUrl: row.sourceUrl ?? undefined,
      places: row.places.map((p) => fromJson<PlaceRecord | null>(p.dataJson, null)).filter((p): p is PlaceRecord => p !== null),
    },
  };
}

async function store(key: string, data: DestinationData): Promise<void> {
  const fields = { name: data.name, lat: data.lat, lon: data.lon, source: data.source, sourceUrl: data.sourceUrl ?? null, fetchedAt: new Date() };
  await prisma.destination.upsert({ where: { id: key }, create: { id: key, ...fields }, update: fields });
  for (const place of data.places) {
    // A place near two towns belongs to whichever was looked up last; its id stays the same.
    const values = { destinationId: key, dataJson: toJson(place) };
    await prisma.place.upsert({ where: { id: `${key}:${place.id}` }, create: { id: `${key}:${place.id}`, ...values }, update: values });
  }
}

/** Like getDestination, but never goes to the network. For reading trips that already exist. */
export async function getKnownDestination(name: string): Promise<DestinationData | null> {
  return findCurated(name) ?? (await readStored(normaliseName(name)))?.data ?? null;
}

/** Names for place ids, from the built-in list and from earlier lookups. */
export async function placeNames(ids: string[]): Promise<Map<string, string>> {
  const names = new Map(CURATED_DESTINATIONS.flatMap((d) => d.places).map((p) => [p.id, p.name]));
  const missing = [...new Set(ids)].filter((id) => !names.has(id));
  if (missing.length) {
    const rows = await prisma.place.findMany({ where: { OR: missing.map((id) => ({ id: { endsWith: `:${id}` } })) } });
    for (const row of rows) {
      const place = fromJson<PlaceRecord | null>(row.dataJson, null);
      if (place) names.set(place.id, place.name);
    }
  }
  return names;
}

/** Places for a destination, or null when nothing reliable is known about it. */
export async function getDestination(name: string): Promise<DestinationData | null> {
  const curated = findCurated(name);
  if (curated) return curated;

  const key = normaliseName(name);
  if (!key) return null;
  const stored = await readStored(key);
  if (stored && Date.now() - stored.fetchedAt.getTime() < REFRESH_AFTER_MS) return stored.data;

  try {
    const fresh = await lookupOnWikidata(name);
    if (fresh) await store(key, fresh);
    return fresh ?? stored?.data ?? null;
  } catch (err) {
    console.error("[places] Could not look up a destination:", key, err);
    return stored?.data ?? null;
  }
}
