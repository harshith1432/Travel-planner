import type { DestinationData, PlaceCategory, PlaceRecord } from "./types.js";
import { haversineKm } from "../planning/geo.js";

/**
 * Looks up a destination and the visitor places around it on Wikidata, whose facts are free
 * to reuse and store (CC0). Used for destinations that are not in the built-in list.
 */

const SEARCH_URL = "https://www.wikidata.org/w/api.php";
const SPARQL_URL = "https://query.wikidata.org/sparql";
// Wikimedia asks automated clients to say how to reach their operator.
const USER_AGENT = `trip-planner/1.0${process.env.WIKIMEDIA_CONTACT ? ` (${process.env.WIKIMEDIA_CONTACT})` : ""}`;
const TIMEOUT_MS = 15_000;
const RADIUS_KM = 25;
const INDIA_QID = "Q668";

// Wikidata class -> how the planner treats it.
const CLASSES: Record<string, { category: PlaceCategory; indoor: boolean; minutes: number }> = {
  Q570116: { category: "Leisure", indoor: false, minutes: 60 }, // tourist attraction
  Q33506: { category: "Museums", indoor: true, minutes: 90 }, // museum
  Q44539: { category: "Temples", indoor: false, minutes: 45 }, // temple
  Q842402: { category: "Temples", indoor: false, minutes: 45 }, // Hindu temple
  Q32815: { category: "Temples", indoor: false, minutes: 40 }, // mosque
  Q16970: { category: "Historical", indoor: true, minutes: 40 }, // church building
  Q57821: { category: "Historical", indoor: false, minutes: 75 }, // fortification
  Q16560: { category: "Historical", indoor: false, minutes: 90 }, // palace
  Q839954: { category: "Historical", indoor: false, minutes: 75 }, // archaeological site
  Q4989906: { category: "Historical", indoor: false, minutes: 45 }, // monument
  Q40080: { category: "Beach", indoor: false, minutes: 90 }, // beach
  Q34038: { category: "Nature", indoor: false, minutes: 60 }, // waterfall
  Q46169: { category: "Nature", indoor: false, minutes: 150 }, // national park
  Q22698: { category: "Nature", indoor: false, minutes: 60 }, // park
  Q167346: { category: "Nature", indoor: false, minutes: 75 }, // botanical garden
  Q43501: { category: "Nature", indoor: false, minutes: 120 }, // zoo
  Q23397: { category: "Nature", indoor: false, minutes: 60 }, // lake
};

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wikidata answered ${res.status}`);
  return res.json();
}

function sparql(query: string): Promise<any> {
  return getJson(`${SPARQL_URL}?${new URLSearchParams({ query, format: "json" })}`);
}

/** Reads "Point(lon lat)". */
export function parsePoint(wkt: string): { lat: number; lon: number } | null {
  const match = wkt.match(/Point\((-?[\d.]+) (-?[\d.]+)\)/i);
  return match ? { lon: Number(match[1]), lat: Number(match[2]) } : null;
}

const qidOf = (uri: string) => uri.slice(uri.lastIndexOf("/") + 1);

async function findCity(name: string): Promise<{ qid: string; name: string; lat: number; lon: number } | null> {
  const params = new URLSearchParams({ action: "wbsearchentities", search: name, language: "en", type: "item", limit: "10", format: "json" });
  const found = await getJson(`${SEARCH_URL}?${params}`);
  const ids: string[] = (found.search ?? []).map((hit: any) => hit.id).filter((id: string) => /^Q\d+$/.test(id));
  if (!ids.length) return null;

  // Keep only places in India that people live in, in the order the search ranked them.
  const result = await sparql(`
    SELECT DISTINCT ?item ?itemLabel ?coord WHERE {
      VALUES ?item { ${ids.map((id) => `wd:${id}`).join(" ")} }
      ?item wdt:P17 wd:${INDIA_QID}; wdt:P625 ?coord; wdt:P31/wdt:P279* wd:Q486972.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }`);
  const rows = (result.results?.bindings ?? [])
    .map((row: any) => ({ qid: qidOf(row.item.value), name: row.itemLabel?.value ?? name, point: parsePoint(row.coord.value) }))
    .filter((row: any) => row.point)
    .sort((a: any, b: any) => ids.indexOf(a.qid) - ids.indexOf(b.qid));
  const best = rows[0];
  return best ? { qid: best.qid, name: best.name, ...best.point } : null;
}

/** Turns SPARQL rows into place records. One place can appear once per class it belongs to. */
export function rowsToPlaces(rows: any[], center: { lat: number; lon: number }, today: string): PlaceRecord[] {
  const byId = new Map<string, PlaceRecord>();
  for (const row of rows) {
    const qid = qidOf(row.item.value);
    const label: string = row.itemLabel?.value ?? "";
    const point = parsePoint(row.coord.value);
    const kind = CLASSES[qidOf(row.class.value)];
    // An unlabelled item comes back with its own id as the label.
    if (!point || !kind || !label || label === qid || haversineKm(center, point) > RADIUS_KM) continue;

    const existing = byId.get(qid);
    // "tourist attraction" says the least, so any more specific class replaces it.
    if (existing && existing.category !== "Leisure") continue;
    const links = Number(row.links?.value ?? 0);
    byId.set(qid, {
      id: `wd-${qid}`,
      name: label,
      ...point,
      category: kind.category,
      indoor: kind.indoor,
      openingHours: null,
      hoursStatus: null,
      closedDays: [],
      fee: null,
      feeStatus: null,
      visitMinutes: kind.minutes,
      // The number of Wikipedia editions is a rough sign of how well known a place is.
      popularity: Math.min(95, 30 + links * 3),
      manySteps: null,
      source: "Wikidata",
      sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
      checkedAt: today,
    });
  }
  return [...byId.values()].sort((a, b) => b.popularity - a.popularity).slice(0, 40);
}

export async function lookupOnWikidata(name: string): Promise<DestinationData | null> {
  const city = await findCity(name);
  if (!city) return null;

  const result = await sparql(`
    SELECT ?item ?itemLabel ?coord ?class ?links WHERE {
      SERVICE wikibase:around {
        ?item wdt:P625 ?coord.
        bd:serviceParam wikibase:center "Point(${city.lon} ${city.lat})"^^geo:wktLiteral; wikibase:radius "${RADIUS_KM}".
      }
      VALUES ?class { ${Object.keys(CLASSES).map((id) => `wd:${id}`).join(" ")} }
      ?item wdt:P31 ?class; wikibase:sitelinks ?links.
      FILTER(?links > 0)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    } ORDER BY DESC(?links) LIMIT 200`);

  return {
    key: name.trim().toLowerCase(),
    name: city.name,
    lat: city.lat,
    lon: city.lon,
    source: "Wikidata",
    sourceUrl: `https://www.wikidata.org/wiki/${city.qid}`,
    places: rowsToPlaces(result.results?.bindings ?? [], city, new Date().toISOString().slice(0, 10)),
  };
}
