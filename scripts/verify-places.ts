/**
 * Compares the positions in server/places/curated.ts with Wikidata and lists the ones a person
 * should look at. It changes nothing. Run it with: npm run places:verify
 */
import { haversineKm } from "../server/planning/geo.js";
import { CURATED_DESTINATIONS } from "../server/places/curated.js";

const API = "https://www.wikidata.org/w/api.php";
const FAR_KM = 2;

async function get(params: Record<string, string>): Promise<any> {
  const res = await fetch(`${API}?${new URLSearchParams({ format: "json", ...params })}`, { headers: { "User-Agent": "travel-planner-place-check/1.0" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Wikidata answered ${res.status}`);
  return res.json();
}

let checked = 0;
let toReview = 0;
for (const destination of CURATED_DESTINATIONS) {
  for (const place of destination.places) {
    const { search } = await get({ action: "wbsearchentities", search: place.name.split(",")[0], language: "en", limit: "10" });
    const ids = search.map((entry: { id: string }) => entry.id);
    const { entities } = ids.length ? await get({ action: "wbgetentities", ids: ids.join("|"), props: "claims" }) : { entities: {} };
    const matches = Object.entries<any>(entities)
      .flatMap(([id, entity]) => {
        const at = entity.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
        return at ? [{ id, km: haversineKm(place, { lat: at.latitude, lon: at.longitude }) }] : [];
      })
      .sort((a, b) => a.km - b.km);
    checked++;
    if (!matches.length) console.log(`?  ${destination.name}: ${place.name} was not found`);
    else if (matches[0].km > FAR_KM) console.log(`!  ${destination.name}: ${place.name} is ${matches[0].km.toFixed(1)} km from https://www.wikidata.org/wiki/${matches[0].id}`);
    else continue;
    toReview++;
  }
}
console.log(`${checked} places checked, ${toReview} to look at.`);
