import type { ReactNode } from "react";
import { BadgeCheck, Check, Footprints, Lock, Utensils } from "lucide-react";
import { HOLIDAYS } from "../../shared/holidays";
import { Outside } from "../components/ui";
import { HOLIDAY_NAMES, MODES } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { directions, foodSearch, isPoint } from "../lib/links";
import type { PublicTrip, Stop, Trip, TripDay } from "../lib/types";

type AnyDay = TripDay | PublicTrip["days"][number];
type AnyStop = AnyDay["activities"][number];

export const MEALS: Record<string, string> = { Breakfast: msg("Breakfast"), Lunch: msg("Lunch"), Dinner: msg("Dinner"), "Break and toilet stop": msg("Break and toilet stop"), Rest: msg("Rest") };
export const isPause = (stop: AnyStop) => ("isAutomatic" in stop ? stop.isAutomatic : stop.activity in MEALS);

/** One day of a plan. The owner's screen, the shared page and the printed page all use it. */
export function DayStops({ day, trip, near, actions, highlight }: { day: AnyDay; trip?: Trip; near: string; actions?: (stop: Stop, index: number) => ReactNode; highlight?: string | null }) {
  const { t, clock, duration, rupees, date } = useI18n();
  let number = 0;
  let previous: AnyStop | null = null;
  return (
    <ol className="space-y-1">
      {day.activities.map((stop, index) => {
        const full = trip ? (stop as Stop) : null;
        const pause = isPause(stop);
        const leg = stop.transportFromPrevious;
        const from = previous;
        previous = stop;
        if (!pause) number++;
        return (
          <li key={stop.id} className="avoid-break">
            {leg && leg.estMinutes > 0 && (
              <p className="text-sm text-neutral-500 pl-4 border-l-2 border-dashed border-neutral-300 ml-4 py-1 flex flex-wrap gap-x-3">
                <span>{t(MODES[leg.mode] ?? leg.mode)} · {t("{n} km", { n: leg.distanceKm })} · {t("about {n} min", { n: leg.estMinutes })}</span>
                {isPoint(stop) && <Outside href={directions(stop, leg.mode, isPoint(from) ? from : null)} className="underline no-print">{t("Directions")}</Outside>}
              </p>
            )}
            <div className={`rounded-xl p-3 flex gap-3 ${pause ? "bg-neutral-50 border border-neutral-100" : "bg-surface border border-neutral-200"} ${highlight === stop.id ? "ring-2 ring-primary-500" : ""}`}>
              <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${pause ? "bg-neutral-100 text-neutral-500" : "bg-primary-600 text-white"}`} aria-hidden="true">
                {full?.completedAt ? <Check className="w-4 h-4" /> : pause ? <Utensils className="w-4 h-4" /> : number}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-neutral-500">{clock(stop.startMinutes)} – {clock(stop.startMinutes + stop.durationMinutes)} · {duration(stop.durationMinutes)}</p>
                <p className={pause ? "" : "font-semibold"}>{pause ? t(MEALS[stop.activity]) : stop.location}</p>
                {pause && stop.type === "Food" && (
                  <p className="text-sm">
                    <Outside href={foodSearch(trip?.comfort.diet ?? "Any", isPoint(from) ? from.location : near)} className="underline text-primary-700 no-print">{t("Find a place to eat nearby")}</Outside>
                    {trip?.comfort.allergies && <span className="block">{t("Allergies: {text}. Ask the kitchen.", { text: trip.comfort.allergies })}</span>}
                  </p>
                )}
                {!pause && (
                  <div className="text-sm text-neutral-600">
                    {stop.openingHours && <p>{t(stop.place?.hoursStatus === "published" ? "Open {hours}" : "Usually open {hours}", { hours: stop.openingHours })}</p>}
                    {full && <p>{full.cost === null ? t("Ticket price not known") : full.cost === 0 ? t("Free entry") : t("{amount} per person", { amount: rupees(full.cost) })}{full.cost !== null && full.cost > 0 && full.place?.feeStatus === "typical" ? ` (${t("Estimate")})` : ""}</p>}
                    {full?.expectedCrowd === "High" && <p>{t("Often busy at this time")}</p>}
                    {stop.place && (
                      <p className="text-neutral-500">
                        {t("Source")}: {stop.place.sourceUrl ? <Outside href={stop.place.sourceUrl} className="underline">{stop.place.source}</Outside> : stop.place.source}{stop.place.checkedAt && `, ${date(stop.place.checkedAt.slice(0, 10))}`}
                        {full?.place?.feeUrl && <> · <Outside href={full.place.feeUrl} className="underline">{t("Ticket page")}</Outside></>}
                      </p>
                    )}
                    <p className="flex flex-wrap gap-2 mt-1 empty:hidden">
                      {full?.isLocked && <span className="badge badge-neutral"><Lock className="w-3 h-3" aria-hidden="true" />{t("Locked")}</span>}
                      {full?.isBooked && <span className="badge badge-success"><BadgeCheck className="w-3 h-3" aria-hidden="true" />{t("Booked by you")}{full.bookingReference ? `: ${full.bookingReference}` : ""}</span>}
                      {full?.completedAt && <span className="badge badge-success">{t("Done")}</span>}
                    </p>
                  </div>
                )}
                {full && actions && !full.isAutomatic && <div className="no-print">{actions(full, index)}</div>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DayHeading({ day, children }: { day: AnyDay; children?: ReactNode }) {
  const { t, date } = useI18n();
  const holiday = day.date ? HOLIDAYS[day.date] : undefined;
  const isWeekend = day.date ? [0, 6].includes(new Date(`${day.date}T00:00:00Z`).getUTCDay()) : false;
  const walk = Math.max(0, ...day.activities.map((a) => ("walkingDistanceMeters" in a ? (a.walkingDistanceMeters as number | null) ?? 0 : 0)));
  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-semibold text-lg">{t("Day {n}", { n: day.dayNumber })}{day.date ? ` · ${date(day.date)}` : ""}</h3>
        {children}
      </div>
      <div className="text-sm text-neutral-600">
        {walk > 0 && <p className="flex items-center gap-1"><Footprints className="w-4 h-4" aria-hidden="true" />{t("Longest walk: {n} m", { n: walk })}</p>}
        {holiday ? <p>{t("{name}: places are often busy or closed. Start early and check first.", { name: t(HOLIDAY_NAMES[holiday]) })}</p> : isWeekend && <p>{t("Weekend: popular places are often busy. Early morning is usually calmer.")}</p>}
      </div>
    </div>
  );
}
