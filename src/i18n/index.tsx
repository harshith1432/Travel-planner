import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatDate } from "../../shared/dates";
import { hindi } from "./hi";

export type Language = "en" | "hi";
type Values = Record<string, string | number | null | undefined>;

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

const KEY = "language";
const stored = (): Language => {
  try {
    return localStorage.getItem(KEY) === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
};

function build(language: Language) {
  const locale = language === "hi" ? "hi-IN-u-nu-latn" : "en-IN";
  const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
  return {
    language,
    t: (text: string, values?: Values) => translate(language, text, values),
    rupees,
    paise: (amount: number) => `₹${(amount / 100).toLocaleString("en-IN", { minimumFractionDigits: amount % 100 ? 2 : 0, maximumFractionDigits: 2 })}`,
    range: (low: number, high: number) => (Math.round(low) === Math.round(high) ? rupees(low) : `${rupees(low)}–${rupees(high)}`),
    date: (date: string) => formatDate(date, language),
    moment: (iso: string) => new Date(iso).toLocaleString(locale, { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }),
    clock: (minutes: number) => {
      const day = ((minutes % 1440) + 1440) % 1440;
      const hour = Math.floor(day / 60);
      return `${hour % 12 || 12}:${String(day % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
    },
    duration: (minutes: number) => {
      const hours = Math.floor(minutes / 60);
      const rest = minutes % 60;
      const parts = [hours ? translate(language, "{n} h", { n: hours }) : "", rest || !hours ? translate(language, "{n} min", { n: rest }) : ""];
      return parts.filter(Boolean).join(" ");
    },
  };
}

type I18n = ReturnType<typeof build> & { setLanguage: (language: Language) => void };
const Context = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language>(stored);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const setLanguage = useCallback((next: Language) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // The choice then lasts until the page is closed.
    }
    setState(next);
  }, []);
  const value = useMemo(() => ({ ...build(language), setLanguage }), [language, setLanguage]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(Context);
  if (!value) throw new Error("useI18n must be used inside LanguageProvider");
  return value;
}
