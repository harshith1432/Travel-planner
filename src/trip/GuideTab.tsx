import { addDays } from "../../shared/dates";
import { HOLIDAYS, HOLIDAYS_KNOWN_FROM, HOLIDAYS_KNOWN_UNTIL } from "../../shared/holidays";
import PhraseCards from "../components/PhraseCards";
import { Outside, Section } from "../components/ui";
import { guideFor, SCAM_WARNING } from "../content/guides";
import { HOLIDAY_NAMES } from "../content/messages";
import { useI18n } from "../i18n";
import type { TripContext } from "./useTrip";

const REVIEW_AFTER_DAYS = 180;

export default function GuideTab({ trip }: TripContext) {
  const { t, date } = useI18n();
  const guide = guideFor(trip.place?.name ?? trip.destination);
  const start = trip.startDate;
  const end = start && addDays(start, trip.durationDays - 1);
  // Two days either side, because long weekends fill places before and after the holiday.
  const near = start && end ? Object.entries(HOLIDAYS).filter(([day]) => day >= addDays(start, -2) && day <= addDays(end, 2)) : [];
  const known = start && end && start >= HOLIDAYS_KNOWN_FROM && end <= HOLIDAYS_KNOWN_UNTIL;
  const isOld = guide && Date.now() - Date.parse(guide.reviewedOn) > REVIEW_AFTER_DAYS * 86_400_000;
  const list = (title: string, items: string[]) => (
    <>
      <h3 className="font-semibold mt-4 mb-1">{title}</h3>
      <ul className="list-disc pl-5 space-y-1">{items.map((item) => <li key={item}>{t(item)}</li>)}</ul>
    </>
  );
  return (
    <div className="space-y-5">
      <Section title={t("How busy will it be?")}>
        {!start ? <p>{t("Add your dates to see holidays.")}</p> : near.length ? (
          <ul className="list-disc pl-5">{near.map(([day, name]) => <li key={day}>{date(day)}: {t(HOLIDAY_NAMES[name])}</li>)}</ul>
        ) : known ? <p>{t("No national holiday falls on or near your dates. Local festivals are not on our list.")}</p> : <p>{t("We have no checked holiday list for these dates.")}</p>}
        <p className="text-neutral-600 mt-2">{t("There is no live crowd data for India. Popular places are often busy at weekends, on holidays and from late morning. Go early, or compare the “Quieter places” plan.")}</p>
      </Section>
      {guide && (
        <Section title={t(guide.title)}>
          <p className={`text-sm ${isOld ? "text-warning-600 font-semibold" : "text-neutral-600"}`}>{isOld ? t("This text was written on {date} and may be out of date.", { date: date(guide.reviewedOn) }) : t("Written on {date}. Rules change, so check the official site before you go:", { date: date(guide.reviewedOn) })}</p>
          <ul className="mt-1">{guide.links.map((l) => <li key={l.url}><Outside href={l.url}>{t(l.label)}</Outside></li>)}</ul>
          {list(t("Before you go"), guide.before)}
          {list(t("Rules"), guide.rules)}
          {list(t("For older travellers"), guide.elders)}
          <p className="mt-4 p-3 rounded-xl bg-warning-50">{t(SCAM_WARNING.text)} <Outside href={SCAM_WARNING.url}>{t("Government warning")}</Outside></p>
        </Section>
      )}
      <PhraseCards />
    </div>
  );
}
