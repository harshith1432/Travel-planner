import { useEffect, useState } from "react";
import { minutesNowInIndia, todayInIndia } from "../../shared/dates";
import { PlacePhoto } from "../components/Photo";
import { Button, Outside, Section } from "../components/ui";
import { useI18n } from "../i18n";
import { directions, isPoint } from "../lib/links";
import AlertList from "./AlertList";
import { DayHeading, DayStops } from "./DayList";
import StopActions from "./StopActions";
import type { TripContext } from "./useTrip";

const LATE_MINUTES = 20;

export default function TodayTab(context: TripContext) {
  const { trip, canEdit, change, busy } = context;
  const { t, clock, date, duration } = useI18n();
  const [now, setNow] = useState(minutesNowInIndia);
  useEffect(() => {
    const timer = setInterval(() => setNow(minutesNowInIndia()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const day = trip.days.find((d) => d.date === todayInIndia());
  if (!day) {
    return <Section title={t("Today")}><p className="text-neutral-600">{trip.startDate ? t("Your trip starts on {date}. This page then shows your next stop.", { date: date(trip.startDate) }) : t("Add your dates, and this page shows your next stop on each day.")}</p></Section>;
  }
  const next = day.activities.find((a) => !a.isAutomatic && !a.completedAt);
  // Behind: the next stop should have been finished, or started a good while ago.
  const late = next ? now - next.startMinutes : 0;
  const mark = (completed: boolean, id: string) => change(`/stops/${id}`, "PATCH", { completed });
  return (
    <div className="max-w-3xl space-y-6">
      <AlertList {...context} />
      <Section title={next ? t("Next stop") : t("All done for today")}>
        {next && (
          <>
            <PlacePhoto id={next.placeId} className="w-full h-56 rounded-xl mb-4" />
            <p className="font-display text-2xl font-semibold text-neutral-900">{next.location}</p>
            <p className="text-neutral-600">{clock(next.startMinutes)} · {duration(next.durationMinutes)}{next.openingHours && ` · ${t("Usually open {hours}", { hours: next.openingHours })}`}</p>
            <div className="flex flex-wrap gap-3 mt-3">
              {isPoint(next) && <Outside href={directions(next, next.transportFromPrevious?.mode)} className="btn btn-primary">{t("Directions")}</Outside>}
              {canEdit && <Button busy={busy} onClick={() => mark(true, next.id)}>{t("Done")}</Button>}
            </div>
            {late > LATE_MINUTES && (
              <div className="mt-4 p-3 rounded-xl bg-warning-50">
                <p className="font-semibold">{t("Are you still there? The plan had you starting {time} ago.", { time: duration(late) })}</p>
                <p>{t("Mark it as done, or swap, shorten or remove a later stop below.")}</p>
              </div>
            )}
          </>
        )}
      </Section>
      <section>
        <DayHeading day={day} />
        <DayStops
          day={day}
          trip={trip}
          near={trip.destination}
          highlight={next?.id}
          actions={canEdit ? (stop) => (stop.completedAt ? <Button small kind="ghost" busy={busy} onClick={() => mark(false, stop.id)}>{t("Not done yet")}</Button> : <StopActions stop={stop} day={day} trip={trip} change={change} busy={busy} />) : undefined}
        />
      </section>
    </div>
  );
}
