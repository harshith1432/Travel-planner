import { CalendarPlus, Download } from "lucide-react";
import { Modal, Outside } from "../components/ui";
import { MEALS } from "../content/messages";
import { useI18n } from "../i18n";
import { googleCalendar } from "../lib/calendar";
import type { Trip, TripDay } from "../lib/types";
import { isPause } from "./DayList";

export default function CalendarDialog({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const { t, clock, date } = useI18n();
  const location = trip.place?.name ?? trip.destination;
  const link = `${window.location.origin}/trips/${trip.id}`;
  const days = trip.days.filter((day) => day.date && day.activities.length);
  const heading = (day: TripDay) => `${t("Day {n}", { n: day.dayNumber })} · ${date(day.date!)}`;
  const stops = (day: TripDay) => day.activities.map((stop) => `${clock(stop.startMinutes)} ${isPause(stop) ? t(MEALS[stop.activity]) : stop.location}`);

  const wholeTrip = googleCalendar({
    title: t("Trip to {place}", { place: trip.destination }),
    location,
    notes: [link, ...days.flatMap((day) => ["", heading(day), ...stops(day)])],
    when: { from: trip.startDate!, to: trip.days[trip.days.length - 1].date! },
  });
  const oneDay = (day: TripDay) =>
    googleCalendar({
      title: `${trip.destination}: ${t("Day {n}", { n: day.dayNumber })}`,
      location,
      notes: [link, "", ...stops(day)],
      when: { date: day.date!, start: Math.min(...day.activities.map((a) => a.startMinutes)), end: Math.max(...day.activities.map((a) => a.startMinutes + a.durationMinutes)) },
    });

  return (
    <Modal title={t("Add to calendar")} onClose={onClose}>
      <h3 className="font-semibold">{t("Google Calendar")}</h3>
      <p className="text-neutral-600 mb-3">{t("It opens with your plan filled in. Press Save there. If you change the plan later, add it again.")}</p>
      <Outside href={wholeTrip} className="btn btn-primary w-full"><CalendarPlus className="w-4 h-4" aria-hidden="true" />{t("Add the whole trip")}</Outside>
      <p className="text-neutral-600 mt-4">{t("Or add one day at a time, with its start and end time:")}</p>
      <ul className="divide-y divide-neutral-100 max-h-60 overflow-y-auto">
        {days.map((day) => (
          <li key={day.dayNumber} className="flex items-center justify-between gap-3 py-2">
            <span>{heading(day)}</span>
            <Outside href={oneDay(day)} className="btn btn-secondary btn-sm">{t("Add")}<span className="sr-only"> {heading(day)}</span></Outside>
          </li>
        ))}
      </ul>
      <div className="mt-5 pt-5 border-t border-neutral-200">
        <h3 className="font-semibold">{t("Apple, Outlook or another calendar")}</h3>
        <p className="text-neutral-600 mb-3">{t("Download the calendar file, then open it. It has every stop and your reminders.")}</p>
        <a className="btn btn-secondary" href={`/api/trips/${trip.id}/calendar.ics`} download><Download className="w-4 h-4" aria-hidden="true" />{t("Download file")}</a>
      </div>
    </Modal>
  );
}
