import type { SerializedTrip } from "./service.js";

const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Splits lines at 75 bytes, as the iCalendar format requires. */
function fold(line: string): string {
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      parts.push(current);
      current = "";
    }
    current += char;
  }
  return [...parts, current].join("\r\n ");
}

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
/** India has one time zone without daylight saving, so UTC times are exact. */
const at = (date: string, minutes: number) => stamp(new Date(Date.parse(`${date}T00:00:00+05:30`) + minutes * 60_000));

export function buildCalendar(trip: SerializedTrip, now = new Date()): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Travel Saathi//Trip//EN", "CALSCALE:GREGORIAN"];
  const event = (uid: string, start: string, end: string | null, summary: string, extra: string[] = []) =>
    lines.push("BEGIN:VEVENT", `UID:${uid}@travel-saathi`, `DTSTAMP:${stamp(now)}`, start, ...(end ? [end] : []), `SUMMARY:${escapeText(summary)}`, ...extra, "END:VEVENT");

  for (const day of trip.days) {
    for (const activity of day.activities) {
      event(
        activity.id,
        `DTSTART:${at(day.date!, activity.startMinutes)}`,
        `DTEND:${at(day.date!, activity.startMinutes + activity.durationMinutes)}`,
        activity.activity,
        [`LOCATION:${escapeText(activity.location)}`, ...(activity.lat !== null && activity.lon !== null ? [`GEO:${activity.lat};${activity.lon}`] : [])]
      );
    }
    for (const time of trip.comfort.reminders) {
      const minutes = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      event(`reminder-${trip.id}-${day.dayNumber}-${minutes}`, `DTSTART:${at(day.date!, minutes)}`, `DTEND:${at(day.date!, minutes + 10)}`, "Reminder", ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "TRIGGER:PT0M", "END:VALARM"]);
    }
  }
  for (const leg of trip.legs) {
    if (leg.decideBy && leg.status === "waitlisted" && !leg.usingBackup) {
      event(`decide-${leg.id}`, `DTSTART;VALUE=DATE:${leg.decideBy.replace(/-/g, "")}`, null, `Decide: is ${leg.mode} ${leg.number} confirmed?`);
    }
  }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
