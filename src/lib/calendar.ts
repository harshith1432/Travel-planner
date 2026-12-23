import { addDays } from "../../shared/dates";

/** Google's page fails on very long links, and signing in first makes the link longer still. */
const MAX_NOTES = 3500;

/** Leaves out the last lines when the notes are too long for a link. */
function shorten(lines: string[]): string {
  const kept = [...lines];
  const text = () => [...kept, ...(kept.length < lines.length ? ["…"] : [])].join("\n");
  while (kept.length > 1 && encodeURIComponent(text()).length > MAX_NOTES) kept.pop();
  return text();
}

const compact = (date: string) => date.replace(/-/g, "");
/** Minutes can go past midnight, into the next day. */
const at = (date: string, minutes: number) =>
  `${compact(addDays(date, Math.floor(minutes / 1440)))}T${String(Math.floor((minutes % 1440) / 60)).padStart(2, "0")}${String(minutes % 60).padStart(2, "0")}00`;

interface CalendarEvent {
  title: string;
  location: string;
  notes: string[];
  /** The first and last day, or one day with minutes after midnight. */
  when: { from: string; to: string } | { date: string; start: number; end: number };
}

/** Opens Google Calendar with the event filled in. Nothing is saved until the person presses Save there. */
export function googleCalendar({ title, location, notes, when }: CalendarEvent): string {
  // Google counts the end of an all-day event as the day after it.
  const dates = "from" in when ? `${compact(when.from)}/${compact(addDays(when.to, 1))}` : `${at(when.date, when.start)}/${at(when.date, when.end)}`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates, ctz: "Asia/Kolkata", location, details: shorten(notes) })}`;
}
