import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatDate } from "../../shared/dates";
import { translate, type Language, type Values } from "./translate";

export { msg, translate, type Language } from "./translate";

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
