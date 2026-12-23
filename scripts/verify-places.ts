/**
 * Compares the positions in server/places/curated.ts with Wikidata and lists the ones a person
 * should look at. It changes nothing. Run it with: npm run places:verify
 */
import { CURATED_DESTINATIONS } from "../server/places/curated.js";
import { parsePoint } from "../server/places/wikidata.js";
import { haversineKm } from "../server/planning/geo.js";

const FAR_KM = 2;
/** "Vidhana Soudha (outside view)" is "Vidhana Soudha" on Wikidata. */
const plainName = (name: string) => name.replace(/\s*\(.*\)/, "").trim();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One question for each destination, because Wikidata limits how often one may ask. */
async function findByName(names: string[]): Promise<{ name: string; url: string; lat: number; lon: number }[]> {
  const query = `SELECT ?name ?item ?at WHERE {
    VALUES ?name { ${names.map((name) => `${JSON.stringify(name)}@en`).join(" ")} }
    ?item rdfs:label|skos:altLabel ?name; wdt:P625 ?at.
  }`;
  const res = await fetch(`https://query.wikidata.org/sparql?${new URLSearchParams({ query, format: "json" })}`, {
    headers: { "User-Agent": "travel-planner-place-check/1.0" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Wikidata answered ${res.status}. Try again later.`);
  const body = await res.json();
  return body.results.bindings.flatMap((row: any) => {
    const point = parsePoint(row.at.value);
    return point ? [{ name: row.name.value, url: row.item.value, ...point }] : [];
  });
}

const missing: string[] = [];
let checked = 0;
let far = 0;
for (const destination of CURATED_DESTINATIONS) {
  const found = await findByName([...new Set(destination.places.map((place) => plainName(place.name)))]);
  for (const place of destination.places) {
    checked++;
    const [nearest] = found
      .filter((item) => item.name === plainName(place.name))
      .map((item) => ({ ...item, km: haversineKm(place, item) }))
      .sort((a, b) => a.km - b.km);
    if (!nearest) missing.push(`${place.name} (${destination.name})`);
    else if (nearest.km > FAR_KM) {
      far++;
      console.log(`${destination.name}: ${place.name} is ${nearest.km.toFixed(1)} km from ${nearest.url} (${nearest.lat}, ${nearest.lon})`);
    }
  }
  await wait(1000);
}
console.log(`\nNot found by this name: ${missing.join(", ") || "none"}`);
console.log(`\n${checked} places checked: ${far} far away, ${missing.length} not found.`);
