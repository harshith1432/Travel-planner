import type { ReactNode } from "react";
import { BadgeCheck, Bus, Car, Check, Clock, Coffee, Footprints, Lock, Ticket, TramFront, Users, Utensils } from "lucide-react";
import { HOLIDAYS } from "../../shared/holidays";
import { PlacePhoto } from "../components/Photo";
import { Outside } from "../components/ui";
import { HOLIDAY_NAMES, MODES } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { directions, foodSearch, isPoint } from "../lib/links";
import type { PublicTrip, Stop, Trip, TripDay } from "../lib/types";

type AnyDay = TripDay | PublicTrip["days"][number];
type AnyStop = AnyDay["activities"][number];

const MEALS: Record<string, string> = { Breakfast: msg("Breakfast"), Lunch: msg("Lunch"), Dinner: msg("Dinner"), "Break and toilet stop": msg("Break and toilet stop"), Rest: msg("Rest") };
const MODE_ICONS: Record<string, typeof Car> = { Walk: Footprints, Metro: TramFront, Bus };
export const isPause = (stop: AnyStop) => ("isAutomatic" in stop ? stop.isAutomatic : stop.activity in MEALS);

/** One day of a plan. The owner's screen, the shared page, the printed page and the landing page all use it. */
export function DayStops({ day, trip, near, actions, highlight }: { day: AnyDay; trip?: Trip; near: string; actions?: (stop: Stop, index: number) => ReactNode; highlight?: string | null }) {
  const { t, clock, duration, rupees, date } = useI18n();
  let number = 0;
  let previous: AnyStop | null = null;
  return (
    <ol>
      {day.activities.map((stop, index) => {
        const full = trip ? (stop as Stop) : null;
        const pause = isPause(stop);
        const leg = stop.transportFromPrevious;
        const LegIcon = (leg && MODE_ICONS[leg.mode]) || Car;
        const from = previous;
        previous = stop;
        if (!pause) number++;
        const time = <><span className="font-semibold text-neutral-800">{clock(stop.startMinutes)}</span> – {clock(stop.startMinutes + stop.durationMinutes)} · {duration(stop.durationMinutes)}</>;
        return (
          <li key={stop.id} className="avoid-break">
            {leg && leg.estMinutes > 0 && (
              <p className="text-sm text-neutral-500 ml-5 pl-6 border-l-2 border-dotted border-neutral-300 py-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-2"><LegIcon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />{t(MODES[leg.mode] ?? leg.mode)} · {t("{n} km", { n: leg.distanceKm })} · {t("about {n} min", { n: leg.estMinutes })}</span>
                {isPoint(stop) && <Outside href={directions(stop, leg.mode, isPoint(from) ? from : null)} className="underline underline-offset-4 text-primary-700 no-print">{t("Directions")}</Outside>}
              </p>
            )}
            {pause ? (
              <div className={`flex items-start gap-3 py-2 ${!leg?.estMinutes && index > 0 ? "mt-2" : ""}`}>
                <span className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-accent-100 text-accent-700" aria-hidden="true">{stop.type === "Food" ? <Utensils className="w-4 h-4" /> : <Coffee className="w-4 h-4" />}</span>
                <div className="min-w-0 flex-1 text-sm text-neutral-500">
                  <p className="text-base font-semibold text-neutral-800">{t(MEALS[stop.activity])}</p>
                  <p>{time}</p>
                  {stop.type === "Food" && (
                    <>
                      <Outside href={foodSearch(trip?.comfort.diet ?? "Any", isPoint(from) ? from.location : near)} className="underline underline-offset-4 text-primary-700 no-print">{t("Find a place to eat nearby")}</Outside>
                      {trip?.comfort.allergies && <span className="block">{t("Allergies: {text}. Ask the kitchen.", { text: trip.comfort.allergies })}</span>}
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className={`card overflow-hidden sm:flex ${!leg?.estMinutes && index > 0 ? "mt-2" : ""} ${highlight === stop.id ? "ring-2 ring-primary-600" : ""}`}>
                <div className="relative sm:w-56 flex-shrink-0">
                  <PlacePhoto id={stop.placeId} className="no-print w-full h-44 sm:absolute sm:inset-0 sm:h-full" />
                  <span className="absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center font-semibold bg-primary-700 text-white border-2 border-white" aria-hidden="true">
                    {full?.completedAt ? <Check className="w-4 h-4" /> : number}
                  </span>
                </div>
                <div className="min-w-0 flex-1 p-4 sm:p-5">
                  <p className="text-sm text-neutral-500">{time}</p>
                  <h4 className="font-display font-semibold text-xl text-neutral-900 leading-snug">{stop.location}</h4>
                  <ul className="mt-2 text-sm text-neutral-600 flex flex-wrap gap-x-5 gap-y-1">
                    {stop.openingHours && <li className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-neutral-400" aria-hidden="true" />{t(stop.place?.hoursStatus === "published" ? "Open {hours}" : "Usually open {hours}", { hours: stop.openingHours })}</li>}
                    {full && <li className="flex items-center gap-1.5"><Ticket className="w-4 h-4 text-neutral-400" aria-hidden="true" />{full.cost === null ? t("Ticket price not known") : full.cost === 0 ? t("Free entry") : t("{amount} per person", { amount: rupees(full.cost) })}{full.cost !== null && full.cost > 0 && full.place?.feeStatus === "typical" ? ` (${t("Estimate")})` : ""}</li>}
                    {full?.expectedCrowd === "High" && <li className="flex items-center gap-1.5 text-warning-600"><Users className="w-4 h-4" aria-hidden="true" />{t("Often busy at this time")}</li>}
                  </ul>
                  <p className="flex flex-wrap gap-2 mt-2 empty:hidden">
                    {full?.isLocked && <span className="badge badge-neutral"><Lock className="w-3 h-3" aria-hidden="true" />{t("Locked")}</span>}
                    {full?.isBooked && <span className="badge badge-success"><BadgeCheck className="w-3 h-3" aria-hidden="true" />{t("Booked by you")}{full.bookingReference ? `: ${full.bookingReference}` : ""}</span>}
                    {full?.completedAt && <span className="badge badge-success">{t("Done")}</span>}
                  </p>
                  {stop.place && (
                    <p className="text-xs text-neutral-500 mt-2">
                      {t("Source")}: {stop.place.sourceUrl ? <Outside href={stop.place.sourceUrl} className="underline">{stop.place.source}</Outside> : stop.place.source}{stop.place.checkedAt && `, ${date(stop.place.checkedAt.slice(0, 10))}`}
                      {full?.place?.feeUrl && <> · <Outside href={full.place.feeUrl} className="underline">{t("Ticket page")}</Outside></>}
                    </p>
                  )}
                  {full && actions && !full.isAutomatic && <div className="no-print mt-3 pt-2 border-t border-neutral-100">{actions(full, index)}</div>}
                </div>
              </div>
            )}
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
    <div className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-semibold text-2xl">{t("Day {n}", { n: day.dayNumber })}{day.date && <span className="font-normal text-neutral-500"> · {date(day.date)}</span>}</h3>
        {children}
      </div>
      <div className="text-sm text-neutral-600 mt-1">
        {walk > 0 && <p className="flex items-center gap-1.5"><Footprints className="w-4 h-4" aria-hidden="true" />{t("Longest walk: {n} m", { n: walk })}</p>}
        {holiday ? <p>{t("{name}: places are often busy or closed. Start early and check first.", { name: t(HOLIDAY_NAMES[holiday]) })}</p> : isWeekend && <p>{t("Weekend: popular places are often busy. Early morning is usually calmer.")}</p>}
      </div>
    </div>
  );
}
