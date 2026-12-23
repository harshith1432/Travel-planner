import { useState, type FormEvent } from "react";
import { Check as Tick } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { DEFAULT_COMFORT } from "../../server/planning/types";
import type { ParsedRequest } from "../../server/planning/parse";
import type { Feasibility } from "../../server/planning/feasibility";
import { todayInIndia } from "../../shared/dates";
import ComfortFields from "../components/ComfortFields";
import { CoverPhoto } from "../components/Photo";
import { useToaster } from "../components/Toaster";
import { Button, Check, Chips, Field, Loading, NumberField, Section, Select } from "../components/ui";
import { DESTINATIONS, findDestination } from "../content/destinations";
import { INTERESTS, PACES, PROBLEMS, SUGGESTIONS, WAKE_TIMES } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { api } from "../lib/api";

const EMPTY = {
  currentLocation: "",
  destination: "",
  startDate: "",
  durationDays: 3 as number | null,
  travelersCount: 2 as number | null,
  budget: null as number | null,
  hasStay: false,
  hotelPreference: "No Preference",
  travelStyle: "Balanced",
  pace: "Moderate",
  wakeTimePreference: "Standard",
  arrivalTime: "",
  departureTime: "",
  interests: [] as string[],
  mustSee: "",
  comfort: DEFAULT_COMFORT,
};
const HOTELS = [
  ["No Preference", msg("Choose for my budget")], ["Dharamshala", msg("Dharamshala or hostel")], ["Budget Hotel", msg("Budget hotel")], ["Homestay", msg("Homestay")],
  ["3 Star", msg("3-star hotel")], ["4 Star", msg("4-star hotel")], ["5 Star", msg("5-star hotel")],
] as const;
const STYLES = [["Budget", msg("Low cost")], ["Balanced", msg("Normal")], ["Luxury", msg("Comfort first")]] as const;

const list = (text: string) => text.split(",").map((item) => item.trim()).filter(Boolean);

export default function TripCreate() {
  const { t, rupees } = useI18n();
  const { toast } = useToaster();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState(() => ({ ...EMPTY, destination: params.get("to")?.slice(0, 80) ?? "" }));
  const chosen = findDestination(form.destination);
  const [description, setDescription] = useState("");
  const [state, setState] = useState<"editing" | "reading" | "checking" | "planning">("editing");
  const [check, setCheck] = useState<Feasibility | null>(null);
  const set = (changes: Partial<typeof EMPTY>) => {
    setForm((current) => ({ ...current, ...changes }));
    setCheck(null);
  };

  const fail = (err: unknown) => {
    setState("editing");
    toast({ type: "error", title: t("That did not work"), message: t((err as Error).message) });
  };

  const readDescription = async () => {
    setState("reading");
    try {
      const { parsed } = await api<{ parsed: ParsedRequest }>("/trips/parse-description", "POST", { description });
      const { mustSee, diet, avoidStairs, ...rest } = parsed;
      const found = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined && value !== null));
      set({
        ...(found as Partial<typeof EMPTY>),
        ...(mustSee?.length ? { mustSee: mustSee.join(", ") } : {}),
        comfort: { ...form.comfort, ...(diet ? { diet: diet as typeof form.comfort.diet } : {}), ...(avoidStairs ? { avoidStairs } : {}) },
      });
      setState("editing");
      const count = Object.values(parsed).filter((value) => value !== undefined && value !== null).length;
      toast(count ? { type: "success", title: t("We filled in the form. Please check it.") } : { type: "info", title: t("We could not read that. Please fill in the form.") });
    } catch (err) {
      fail(err);
    }
  };

  const request = (from: typeof EMPTY) => ({
    ...from,
    startDate: from.startDate || null,
    arrivalTime: from.arrivalTime || null,
    departureTime: from.departureTime || null,
    mustSee: list(from.mustSee),
  });

  const plan = async (from = form) => {
    setState("planning");
    try {
      const { tripId } = await api<{ tripId: string }>("/trips", "POST", request(from));
      navigate(`/trips/${tripId}`);
    } catch (err) {
      fail(err);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setState("checking");
    try {
      const result = await api<Feasibility>("/trips/check", "POST", request(form));
      if (!result.problems.length) return plan();
      setCheck(result);
      setState("editing");
    } catch (err) {
      fail(err);
    }
  };

  const accept = ({ code, values }: Feasibility["suggestions"][number]) => {
    if (code === "SHORTEN" || code === "ADD_DAY") set({ durationDays: Number(values.days) });
    else if (code === "RAISE_BUDGET") set({ budget: Number(values.amount) });
    else set({ hotelPreference: "Dharamshala" });
  };
  const amounts = (values: Record<string, string | number>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, ["short", "lowest", "amount"].includes(key) ? rupees(Number(value)) : value]));

  if (state === "planning") return <Loading text={t("Making and checking your plans…")} />;
  const cannotPlan = check?.problems.some((p) => p.code === "UNKNOWN_DESTINATION");
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] items-start">
      <div className="space-y-5 min-w-0">
        <h1 className="font-display text-4xl font-semibold">{t("Plan a new trip")}</h1>

        <Section title={t("Say it in your own words")}>
          <label className="label" htmlFor="description">{t("English, Hindi or Hinglish. This is optional.")}</label>
          <textarea id="description" className="input" rows={2} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("3 din ka Goa trip, 2 log, budget 15 hazaar")} />
          <Button className="mt-3" busy={state === "reading"} disabled={description.trim().length < 3} onClick={readDescription}>{t("Fill in the form")}</Button>
        </Section>

        <form onSubmit={submit} className="space-y-5">
          <Section title={t("Your trip")}>
            <div className="flex gap-3 overflow-x-auto pb-3 mb-3 -mx-1 px-1" role="group" aria-label={t("Destinations with photos")}>
              {DESTINATIONS.map((d) => (
                <button key={d.key} type="button" aria-pressed={chosen?.key === d.key} onClick={() => set({ destination: d.name })} className="w-28 flex-shrink-0 text-sm leading-tight text-left">
                  <CoverPhoto destination={d.name} className={`w-28 h-20 rounded-xl mb-1.5 ${chosen?.key === d.key ? "ring-3 ring-primary-600 ring-offset-1" : ""}`} />
                  <span className={chosen?.key === d.key ? "font-semibold text-primary-700" : ""}>{d.name}</span>
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label={t("Starting from")} required maxLength={80} value={form.currentLocation} onChange={(e) => set({ currentLocation: e.target.value })} />
              <Field label={t("Going to")} required maxLength={80} value={form.destination} onChange={(e) => set({ destination: e.target.value })} />
              <Field label={t("First day")} hint={t("Leave empty if you have not decided.")} type="date" min={todayInIndia()} value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
              <NumberField label={t("Number of days")} required min={1} max={30} step={1} value={form.durationDays} onValue={(durationDays) => set({ durationDays })} />
              <NumberField label={t("Number of people")} required min={1} max={30} step={1} value={form.travelersCount} onValue={(travelersCount) => set({ travelersCount })} />
              <NumberField label={t("Budget for everyone together (₹)")} required min={500} max={10000000} step="any" value={form.budget} onValue={(budget) => set({ budget })} />
            </div>
          </Section>

          <details className="card p-4 sm:p-6 group">
            <summary className="font-display font-semibold text-xl cursor-pointer">{t("More choices")}</summary>
            <div className="space-y-5 mt-4">
              <Chips label={t("What do you like?")} options={INTERESTS.map(([v, text]) => [v, t(text)] as const)} selected={form.interests} onToggle={(v) => set({ interests: form.interests.includes(v) ? form.interests.filter((i) => i !== v) : [...form.interests, v] })} />
              <Field label={t("Places you must see")} hint={t("Separate them with commas.")} value={form.mustSee} onChange={(e) => set({ mustSee: e.target.value })} />
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={t("Arrival time on the first day")} type="time" value={form.arrivalTime} onChange={(e) => set({ arrivalTime: e.target.value })} />
                <Field label={t("Departure time on the last day")} type="time" value={form.departureTime} onChange={(e) => set({ departureTime: e.target.value })} />
                <Select label={t("Pace")} value={form.pace} onChange={(e) => set({ pace: e.target.value })} options={PACES.map(([v, text]) => [v, t(text)] as const)} />
                <Select label={t("Start of the day")} value={form.wakeTimePreference} onChange={(e) => set({ wakeTimePreference: e.target.value })} options={WAKE_TIMES.map(([v, text]) => [v, t(text)] as const)} />
                <Select label={t("Spending")} value={form.travelStyle} onChange={(e) => set({ travelStyle: e.target.value })} options={STYLES.map(([v, text]) => [v, t(text)] as const)} />
                {!form.hasStay && <Select label={t("Stay")} value={form.hotelPreference} onChange={(e) => set({ hotelPreference: e.target.value })} options={HOTELS.map(([v, text]) => [v, t(text)] as const)} />}
              </div>
              <Check label={t("I already have a free place to stay")} checked={form.hasStay} onChange={(hasStay) => set({ hasStay })} />
              <h3 className="font-semibold">{t("Comfort and food")}</h3>
              <ComfortFields value={form.comfort} onChange={(comfort) => set({ comfort })} />
            </div>
          </details>

          {check && (
            <div className="card p-4 sm:p-6 border-warning-500" role="alert">
              <h2 className="font-display font-semibold text-xl mb-2">{check.possible && !cannotPlan ? t("Please look at this first") : t("This will not work as it is")}</h2>
              <ul className="list-disc pl-5 space-y-1 mb-4">
                {check.problems.map((p, i) => <li key={i}>{t(PROBLEMS[p.code], amounts(p.values))}</li>)}
              </ul>
              <div className="flex flex-wrap gap-2">
                {check.suggestions.map((s) => <Button key={s.code} onClick={() => accept(s)}>{t(SUGGESTIONS[s.code], amounts(s.values))}</Button>)}
                {!cannotPlan && <Button kind="ghost" onClick={() => plan()}>{t("Make a plan anyway")}</Button>}
              </div>
            </div>
          )}
          <Button type="submit" kind="primary" className="btn-lg w-full" busy={state === "checking"}>{t("Make my plan")}</Button>
        </form>
      </div>
      <aside className="hidden lg:block card overflow-hidden sticky top-20">
        <CoverPhoto destination={form.destination || "Jaipur"} className="w-full h-56" />
        <div className="p-6">
          <h2 className="font-display font-semibold text-2xl mb-3">{chosen?.name ?? t("What you get")}</h2>
          <ul className="space-y-3">
            {[t("A plan for each day, with times and photos"), t("A cost range for the whole group"), t("Five plans to compare, and you can change every stop")].map((text) => <li key={text} className="flex gap-3"><Tick className="w-5 h-5 mt-0.5 text-primary-600 flex-shrink-0" aria-hidden="true" />{text}</li>)}
          </ul>
        </div>
      </aside>
    </div>
  );
}
