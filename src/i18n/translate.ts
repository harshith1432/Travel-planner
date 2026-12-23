import { hindi } from "./hi";

/** Kept apart from React, because the server writes the data download in the same words. */

export type Language = "en" | "hi";
export type Values = Record<string, string | number | null | undefined>;

/** Marks text that is translated later, where it is shown. tests/i18n.test.ts looks for it. */
export const msg = (text: string) => text;

/** English needs its own words for one. Hindi here reads the same for one and many. */
const ONE: Record<string, string> = {
  "{n} days": "{n} day",
  "{n} people": "{n} person",
  "{n} sights": "{n} sight",
  "{n} problems to fix": "{n} problem to fix",
  "{n} things to check yourself": "{n} thing to check yourself",
  "For {n} people together. {amount} per person.": "For {n} person.",
  "We do not know the ticket price of {n} stops. The higher total adds ₹100 per person for each.": "We do not know the ticket price of {n} stop. The higher total adds ₹100 per person for it.",
};

export function translate(language: Language, text: string, values: Values = {}): string {
  const found = language === "hi" ? hindi[text] ?? text : values.n === 1 ? ONE[text] ?? text : text;
  return found.replace(/\{(\w+)\}/g, (whole, name) => (values[name] === undefined || values[name] === null ? whole : String(values[name])));
}
