import fs from "fs";
import { describe, expect, it } from "vitest";
import { CURATED_DESTINATIONS } from "../server/places/curated.js";
import { DESTINATIONS, findDestination } from "../src/content/destinations.js";
import { PHOTOS, WITHOUT_PHOTO } from "../src/content/photos.js";

const places = CURATED_DESTINATIONS.flatMap((d) => d.places);

describe("Photos", () => {
  it("show the same destinations as the places list", () => {
    const shape = (list: readonly { key: string; name: string; aliases: readonly string[] }[]) => list.map(({ key, name, aliases }) => ({ key, name, aliases: [...aliases] })).sort((a, b) => a.key.localeCompare(b.key));
    expect(shape(DESTINATIONS)).toEqual(shape(CURATED_DESTINATIONS));
  });
  it("exist for every destination and place that should have one, with nothing left over", () => {
    const wanted = [...places.map((p) => p.id).filter((id) => !WITHOUT_PHOTO.includes(id)), ...DESTINATIONS.map((d) => `cover-${d.key}`)].sort();
    expect(Object.keys(PHOTOS).sort()).toEqual(wanted);
    const files = [...wanted, ...DESTINATIONS.map((d) => `cover-${d.key}-small`)].map((id) => `${id}.webp`).sort();
    expect(fs.readdirSync("public/photos").sort()).toEqual(files);
  });
  it("name the photographer, and have a licence that lets us use them", () => {
    for (const [id, photo] of Object.entries(PHOTOS)) {
      expect(photo.by, id).toBeTruthy();
      expect(photo.licence, id).toMatch(/^(CC0|CC BY(-SA)? \d\.\d|Public domain|Free Art License)/);
      expect(photo.page, id).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
  it("find a destination in someone's own words", () => {
    expect(findDestination("Bangalore, Karnataka")?.key).toBe("bengaluru");
    expect(findDestination("Goalpara")).toBeUndefined();
  });
});
