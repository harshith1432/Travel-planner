import { useEffect } from "react";
import { Compass } from "lucide-react";
import { addDays } from "../../shared/dates";
import { HOLIDAYS } from "../../shared/holidays";
import { HELPLINES } from "../components/Emergency";
import { credit, CoverPhoto, PlacePhoto } from "../components/Photo";
import { findDestination } from "../content/destinations";
import { COSTS, HOLIDAY_NAMES, MEALS, MODES, STAYS, TICKET_STATUSES } from "../content/messages";
import { PHOTOS } from "../content/photos";
import { useI18n } from "../i18n";
import type { PublicTrip, Stop, Trip } from "../lib/types";
import { isPause } from "./DayList";
import { useIssueText } from "./Issues";

/** Opens the print window once the photos of the paper version are there. A slow connection holds it up for five seconds at most. */
export async function printPlan() {
  const photos = [...document.querySelectorAll<HTMLImageElement>(".paper img")];
  const ready = photos.map((photo) => {
    photo.loading = "eager";
    return photo.decode().catch(() => undefined);
  });
  await Promise.race([Promise.all(ready), new Promise((done) => setTimeout(done, 5000))]);
  window.print();
}

/** The trip as a paper document. It is on the page all the time, but only seen when printing. Shared trips have no money, tickets or people in them. */
export default function PrintPlan({ trip, shared }: { trip: Trip; shared?: undefined } | { trip?: undefined; shared: PublicTrip }) {
  const { t, clock, date, duration, moment, range, rupees } = useI18n();
  const issueText = useIssueText();
  const plan = trip ?? shared;
  const place = plan.place?.name ?? plan.destination;
  const title = t("Trip to {place}", { place });

  // Browsers offer the page title as the name of the PDF.
  useEffect(() => {
    const before = document.title;
    const name = () => { document.title = `${title} - Travel Saathi`; };
    const restore = () => { document.title = before; };
    window.addEventListener("beforeprint", name);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", name);
      window.removeEventListener("afterprint", restore);
      restore();
    };
  }, [title]);

  const withYear = (day: string) => `${date(day)} ${day.slice(0, 4)}`;
  const dates = !plan.startDate ? t("No dates yet") : plan.durationDays > 1 ? `${date(plan.startDate)} – ${withYear(addDays(plan.startDate, plan.durationDays - 1))}` : withYear(plan.startDate);
  const facts = [
    [t("Dates"), dates],
    [t("Length"), t("{n} days", { n: plan.durationDays })],
    [t("Starting from"), plan.currentLocation],
    ...(trip ? [[t("Group"), t("{n} people", { n: trip.travelersCount })], [t("Likely cost"), range(trip.costs.low, trip.costs.high)]] : []),
  ];
  const checks = trip?.issues ?? [];
  const photos = [`cover-${findDestination(place)?.key}`, ...plan.days.flatMap((day) => day.activities.map((stop) => stop.placeId ?? ""))].filter((id) => PHOTOS[id]);

  return (
    <article className="paper hidden print-only">
      <header className="paper-cover">
        <CoverPhoto destination={place} />
        <div className="paper-shade" />
        <p className="paper-brand"><Compass aria-hidden="true" />Travel Saathi</p>
        <h1>{title}</h1>
      </header>
      <dl className="paper-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>

      <section>
        <h2>{t("Your trip at a glance")}</h2>
        <table>
          <tbody>
            {plan.days.map((day) => (
              <tr key={day.dayNumber}>
                <th scope="row">{t("Day {n}", { n: day.dayNumber })}{day.date && <small>{date(day.date)}</small>}</th>
                <td>{day.activities.filter((stop) => !isPause(stop)).map((stop) => stop.location).join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {trip && (trip.legs.length > 0 || trip.stay?.name) && (
        <section className="paper-keep">
          <h2>{t("Tickets and stay")}</h2>
          <table>
            <tbody>
              {trip.legs.map((leg) => {
                const used = leg.usingBackup && leg.backup ? leg.backup : leg;
                return (
                  <tr key={leg.id}>
                    <th scope="row">{leg.direction === "outbound" ? t("Going there") : t("Coming back")}</th>
                    <td>
                      <strong>{t(MODES[used.mode] ?? used.mode)} {used.number}</strong> · {leg.fromPlace} → {leg.toPlace}
                      <small>{[(used.departAt || used.arriveAt) && `${used.departAt ? moment(used.departAt) : "?"} → ${used.arriveAt ? moment(used.arriveAt) : "?"}`, used === leg ? t(TICKET_STATUSES.find(([status]) => status === leg.status)![1]) : t("Plan B, in use")].filter(Boolean).join(" · ")}</small>
                    </td>
                  </tr>
                );
              })}
              {trip.stay?.name && <tr><th scope="row">{t("Stay")}</th><td><strong>{trip.stay.name}</strong><small>{t(STAYS[trip.stay.tier])}</small></td></tr>}
            </tbody>
          </table>
        </section>
      )}

      {plan.days.map((day) => {
        const holiday = day.date ? HOLIDAYS[day.date] : undefined;
        const weather = trip?.weather?.days.find((d) => d.date === day.date);
        return (
          <section key={day.dayNumber} className="paper-keep">
            <h2 className="paper-day"><span>{t("Day {n}", { n: day.dayNumber })}</span>{day.date && <small>{withYear(day.date)}</small>}</h2>
            {holiday && <p className="paper-note">{t("{name}: places are often busy or closed. Start early and check first.", { name: t(HOLIDAY_NAMES[holiday]) })}</p>}
            {weather && <p className="paper-note">{t("Forecast: {min}–{max} °C, {rain} mm rain", { min: Math.round(weather.minC), max: Math.round(weather.maxC), rain: Math.round(weather.rainMm) })} ({trip!.weather!.source}, {moment(trip!.weather!.fetchedAt)})</p>}
            <ol>
              {day.activities.map((stop) => {
                const pause = isPause(stop);
                const own = trip ? (stop as Stop) : null;
                const leg = stop.transportFromPrevious;
                const details = pause ? [] : [
                  stop.openingHours && t(stop.place?.hoursStatus === "published" ? "Open {hours}" : "Usually open {hours}", { hours: stop.openingHours }),
                  own && (own.cost === null ? t("Ticket price not known") : own.cost === 0 ? t("Free entry") : `${t("{amount} per person", { amount: rupees(own.cost) })}${own.place?.feeStatus === "typical" ? ` (${t("Estimate")})` : ""}`),
                ].filter(Boolean);
                return (
                  <li key={stop.id} className={pause ? "paper-pause" : ""}>
                    <p className="paper-time"><strong>{clock(stop.startMinutes)}</strong><small>{duration(stop.durationMinutes)}</small></p>
                    <div>
                      <h3>{pause ? t(MEALS[stop.activity]) : stop.location}</h3>
                      {details.length > 0 && <p>{details.join(" · ")}</p>}
                      {own?.expectedCrowd === "High" && !pause && <p>{t("Often busy at this time")}</p>}
                      {own?.isBooked && <p><strong>{t("Booked by you")}{own.bookingReference ? `: ${own.bookingReference}` : ""}</strong></p>}
                      {leg && leg.estMinutes > 0 && <p className="paper-leg">{t("Getting here")}: {[t(MODES[leg.mode] ?? leg.mode), leg.distanceKm > 0 && t("{n} km", { n: leg.distanceKm }), t("about {n} min", { n: leg.estMinutes })].filter(Boolean).join(", ")}</p>}
                    </div>
                    {!pause && <PlacePhoto id={stop.placeId} />}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {trip && (
        <section className="paper-keep">
          <h2>{t("What this trip is likely to cost")}</h2>
          <table className="paper-costs">
            <tbody>
              {trip.costs.lines.map((line) => <tr key={line.category}><td>{t(COSTS[line.category])}</td><td className="paper-amount">{range(line.low, line.high)}</td></tr>)}
              <tr className="paper-total"><td>{t("Total for {n} people", { n: trip.travelersCount })}</td><td className="paper-amount">{range(trip.costs.low, trip.costs.high)}</td></tr>
            </tbody>
          </table>
          <p className="paper-note">{t("These amounts are estimates for the whole group.")} {t("{amount} per person", { amount: range(trip.costs.perPersonLow, trip.costs.perPersonHigh) })}.</p>
        </section>
      )}

      <section className="paper-keep">
        <h2>{t("Check before you go")}</h2>
        <ul className="paper-checks">
          {!plan.startDate && <li>{t("Add your dates, so we can check closed days, holidays and weather.")}</li>}
          {trip?.comfort.allergies && <li>{t("Allergies: {text}. Ask the kitchen.", { text: trip.comfort.allergies })}</li>}
          {checks.map((issue, i) => <li key={i}>{issueText(issue)}</li>)}
          <li>{t("Most hours and prices are marked “usually” or “estimate”. Check them before you go.")}</li>
          <li>{t("Travel times are estimates from the distance, not live traffic.")}</li>
        </ul>
      </section>

      <section className="paper-keep">
        <h2>{t("Useful numbers")}</h2>
        <dl className="paper-numbers">
          {[["112", t("Police, fire and ambulance anywhere in India.")], ...HELPLINES.map(([number, label]) => [number, t(label)])].map(([number, label]) => <div key={number}><dt>{number}</dt><dd>{label}</dd></div>)}
        </dl>
      </section>

      {photos.length > 0 && <p className="paper-credits">{t("Photo credits")}: {[...new Set(photos.map(credit))].join("; ")}. Wikimedia Commons. {window.location.host}/photo-credits</p>}
    </article>
  );
}
