import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { hindi } from "../src/i18n/hi.js";

/** Every text passed to t("…") or msg("…") in src, or in the data download that the server writes. */
function texts(): Set<string> {
  const found = new Set<string>();
  const files = ["src", "server/export"].flatMap((folder) => fs.readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) => path.join(folder, file)));
  for (const file of files) {
    if (!/\.tsx?$/.test(file)) continue;
    const source = fs.readFileSync(file, "utf8");
    for (const [, literal] of source.matchAll(/\b(?:t|msg|translate)\((?:language, )?("(?:[^"\\]|\\.)*")/g)) found.add(JSON.parse(literal));
    // Two texts chosen by a condition: t(x ? "…" : "…")
    for (const [, a, b] of source.matchAll(/\bt\([^()"]*(?:"[^"]*")?[^()"]*\? ("[^"]*") : ("[^"]*")/g)) [a, b].forEach((literal) => found.add(JSON.parse(literal)));
  }
  return found;
}
/** Messages the server sends for people to read. Those built from values stay in English. */
function serverMessages(): Set<string> {
  const found = new Set<string>();
  for (const file of fs.readdirSync("server", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".ts")) continue;
    const source = fs.readFileSync(path.join("server", file), "utf8");
    for (const [, literal] of source.matchAll(/(?:HttpError\(\d+, |EditError\(|error: )("(?:[^"\\]|\\.)*")/g)) found.add(JSON.parse(literal));
  }
  return found;
}
const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("Hindi", () => {
  it("has every text on the screens", () => {
    expect([...texts(), ...serverMessages()].filter((text) => !(text in hindi))).toEqual([]);
  });
  it("has no texts that are no longer used", () => {
    const used = new Set([...texts(), ...serverMessages()]);
    expect(Object.keys(hindi).filter((text) => !used.has(text))).toEqual([]);
  });
  it("keeps the same values in each text", () => {
    expect(Object.entries(hindi).filter(([english, text]) => values(english).join() !== values(text).join())).toEqual([]);
  });
});
