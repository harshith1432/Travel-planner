import { useEffect, useRef } from "react";
import { CloudRain } from "lucide-react";
import { addDays, daysBetween, todayInIndia } from "../../shared/dates";
import { Button, Outside } from "../components/ui";
import { HAZARDS } from "../content/messages";
import { useI18n } from "../i18n";
import { api } from "../lib/api";
import type { TripContext } from "./useTrip";

/** Forecast and official warnings. Nothing in the plan changes until the traveller says so. */
export default function AlertList({ trip, canEdit, savedAt, change, busy, reload }: TripContext) {
  const { t, date, moment } = useI18n();
  const asked = useRef(false);
  const today = todayInIndia();
  const inRange = trip.startDate !== null && daysBetween(today, trip.startDate) < 16 && addDays(trip.startDate, trip.durationDays - 1) >= today;
  useEffect(() => {
    if (!inRange || savedAt || asked.current) return;
    asked.current = true;
    // In the background, so that a slow weather service does not block editing.
    api<{ updated: boolean }>(`/trips/${trip.id}/weather`, "POST").then(reload).catch(() => undefined);
  }, [inRange, savedAt, trip.id, reload]);

  if (!inRange) return null;
  if (!trip.alerts.length) {
    return <p className="no-print text-sm text-neutral-600">{trip.weather ? t("No weather warnings for your outdoor stops. Forecast from {source}, {time}.", { source: trip.weather.source, time: moment(trip.weather.fetchedAt) }) : t("No live weather data right now. Check a forecast before you go out.")}</p>;
  }
  return (
    <section className="no-print space-y-2" aria-label={t("Warnings")}>
      {trip.alerts.map((alert) => {
        const day = trip.days.find((d) => d.dayNumber === alert.dayNumber);
        const text = alert.type === "Weather" ? t(HAZARDS[alert.message] ?? alert.message, { date: day?.date ? date(day.date) : "", place: alert.suggestedAlternative }) : alert.message;
        return (
          <div key={alert.id} className="card p-4 bg-warning-50 border-warning-500">
            <p className="flex gap-2"><CloudRain className="w-5 h-5 flex-shrink-0" aria-hidden="true" /><span>{text}</span></p>
            <p className="text-sm text-neutral-600 mt-1">
              {t("Source")}: {alert.sourceUrl ? <Outside href={alert.sourceUrl} className="underline">{alert.source}</Outside> : alert.source}{alert.fetchedAt ? `, ${moment(alert.fetchedAt)}` : ""}
            </p>
            {canEdit && (
              <div className="flex flex-wrap gap-2 mt-2">
                {alert.alternativeName && <Button small busy={busy} onClick={() => change(`/alerts/${alert.id}/accept`)}>{t("Go to {place} instead (indoors)", { place: alert.alternativeName })}</Button>}
                <Button small kind="ghost" busy={busy} onClick={() => change(`/alerts/${alert.id}/dismiss`)}>{t("Keep my plan")}</Button>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
