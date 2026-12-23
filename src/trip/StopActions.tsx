import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Lock, MoreHorizontal, Repeat, Unlock } from "lucide-react";
import type { SwapOption } from "../../server/trips/service";
import { PlacePhoto } from "../components/Photo";
import { Button, Check, Field, Loading, Modal, NumberField, Select } from "../components/ui";
import { msg, useI18n } from "../i18n";
import { api } from "../lib/api";
import type { Stop, Trip, TripDay } from "../lib/types";
import type { TripContext } from "./useTrip";

const FACTS = [
  ["steps", msg("Steps"), [["none", msg("None")], ["few", msg("A few")], ["many", msg("Many")]]],
  ["wheelchair", msg("Wheelchair can get in"), [["yes", msg("Yes")], ["no", msg("No")]]],
  ["toilet", msg("Toilet"), [["yes", msg("Yes")], ["no", msg("No")]]],
  ["seating", msg("Places to sit"), [["yes", msg("Yes")], ["no", msg("No")]]],
] as const;

export default function StopActions({ stop, day, trip, change, busy }: { stop: Stop; day: TripDay; trip: Trip } & Pick<TripContext, "change" | "busy">) {
  const { t } = useI18n();
  const [open, setOpen] = useState<"swap" | "more" | null>(null);
  const url = `/stops/${stop.id}`;
  const own = day.activities.filter((a) => !a.isAutomatic);
  const index = own.findIndex((a) => a.id === stop.id);
  const move = (dayNumber: number, to: number) => change(`${url}/move`, "POST", { dayNumber, index: to });
  const icon = "btn btn-ghost btn-sm px-2.5";
  return (
    <div className="flex flex-wrap -ml-2">
      <button type="button" className={icon} disabled={busy} aria-pressed={stop.isLocked} onClick={() => change(url, "PATCH", { isLocked: !stop.isLocked })}>
        {stop.isLocked ? <Unlock className="w-4 h-4" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
        {stop.isLocked ? t("Unlock") : t("Lock")}
      </button>
      {!stop.isLocked && (
        <button type="button" className={icon} disabled={busy} onClick={() => setOpen("swap")}>
          <Repeat className="w-4 h-4" aria-hidden="true" />{t("Swap")}
        </button>
      )}
      <button type="button" className={icon} disabled={busy || index === 0} onClick={() => move(day.dayNumber, index - 1)} aria-label={t("Move {place} earlier", { place: stop.location })}>
        <ArrowUp className="w-4 h-4" />
      </button>
      <button type="button" className={icon} disabled={busy || index === own.length - 1} onClick={() => move(day.dayNumber, index + 1)} aria-label={t("Move {place} later", { place: stop.location })}>
        <ArrowDown className="w-4 h-4" />
      </button>
      <button type="button" className={icon} onClick={() => setOpen("more")} aria-label={t("More for {place}", { place: stop.location })}>
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open === "swap" && <SwapDialog stop={stop} tripId={trip.id} busy={busy} change={change} onClose={() => setOpen(null)} />}
      {open === "more" && <MoreDialog stop={stop} day={day} trip={trip} busy={busy} change={change} onClose={() => setOpen(null)} />}
    </div>
  );
}

function SwapDialog({ stop, tripId, busy, change, onClose }: { stop: Stop; tripId: string; onClose: () => void } & Pick<TripContext, "change" | "busy">) {
  const { t, rupees, duration } = useI18n();
  const [options, setOptions] = useState<SwapOption[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ options: SwapOption[] }>(`/trips/${tripId}/stops/${stop.id}/swaps`).then((r) => setOptions(r.options)).catch((err: Error) => setError(err.message));
  }, [stop.id, tripId]);
  return (
    <Modal title={t("Swap {place}", { place: stop.location })} onClose={onClose}>
      {error ? <p role="alert">{t(error)}</p> : !options ? <Loading /> : !options.length ? <p>{t("There is nothing left on our list to swap with.")}</p> : (
        <ul className="space-y-2">
          {options.map((o) => (
            <li key={o.placeId} className="border border-neutral-200 rounded-xl p-3 flex gap-3">
              <PlacePhoto id={o.placeId} className="w-24 h-24 rounded-lg flex-shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold">{o.name}</p>
                <p className="text-sm text-neutral-600">
                  {t("{n} km away", { n: o.distanceKm })}
                  {" · "}
                  {o.costChange === null ? t("price not known") : o.costChange === 0 ? t("same cost") : o.costChange > 0 ? t("{amount} more", { amount: rupees(o.costChange) }) : t("{amount} less", { amount: rupees(-o.costChange) })}
                  {o.minutesChange !== 0 && ` · ${o.minutesChange > 0 ? t("day ends {time} later", { time: duration(o.minutesChange) }) : t("day ends {time} earlier", { time: duration(-o.minutesChange) })}`}
                </p>
                {o.problems > 0 && <p className="text-sm text-danger-600">{t("This would cause a problem in the plan.")}</p>}
                <Button small className="mt-2" busy={busy} onClick={async () => (await change(`/stops/${stop.id}/swap`, "POST", { placeId: o.placeId })) && onClose()}>{t("Use this instead")}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function MoreDialog({ stop, day, trip, busy, change, onClose }: { stop: Stop; day: TripDay; trip: Trip; onClose: () => void } & Pick<TripContext, "change" | "busy">) {
  const { t } = useI18n();
  const [minutes, setMinutes] = useState<number | null>(stop.durationMinutes);
  const [cost, setCost] = useState<number | null>(stop.cost);
  const [isBooked, setBooked] = useState(stop.isBooked);
  const [reference, setReference] = useState(stop.bookingReference ?? "");
  const url = `/stops/${stop.id}`;

  const save = async () => {
    const body = {
      ...(minutes !== stop.durationMinutes && minutes ? { durationMinutes: minutes } : {}),
      ...(cost !== stop.cost ? { cost } : {}),
      ...(isBooked !== stop.isBooked || reference !== (stop.bookingReference ?? "") ? { isBooked, bookingReference: isBooked && reference ? reference : null } : {}),
    };
    if (!Object.keys(body).length || (await change(url, "PATCH", body))) onClose();
  };
  return (
    <Modal title={stop.location} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label={t("Time there (minutes)")} min={10} max={600} value={minutes} onValue={setMinutes} />
          <NumberField label={t("Ticket per person (₹)")} min={0} value={cost} onValue={setCost} />
        </div>
        <Check label={t("I have booked this")} hint={t("Only a note for you. We do not book anything.")} checked={isBooked} onChange={setBooked} />
        {isBooked && <Field label={t("Booking number")} maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />}
        <Button kind="primary" busy={busy} onClick={save}>{t("Save")}</Button>
        {trip.days.length > 1 && (
          <Select
            label={t("Move to another day")}
            value={day.dayNumber}
            disabled={busy}
            onChange={async (e) => (await change(`${url}/move`, "POST", { dayNumber: Number(e.target.value), index: 50 })) && onClose()}
            options={trip.days.map((d) => [String(d.dayNumber), t("Day {n}", { n: d.dayNumber })] as const)}
          />
        )}
        {stop.placeId && <PlaceFacts tripId={trip.id} stopId={stop.id} />}
        <Button kind="danger" busy={busy} onClick={async () => (await change(url, "DELETE")) && onClose()}>{t("Remove from plan")}</Button>
      </div>
    </Modal>
  );
}

interface Fact {
  key: string;
  value: string;
  reportedAt: string;
  agree: number;
  reports: number;
}

/** What travellers saw at this place. Always with a date, and never as a general "accessible" badge. */
function PlaceFacts({ tripId, stopId }: { tripId: string; stopId: string }) {
  const { t, moment } = useI18n();
  const [facts, setFacts] = useState<Fact[] | null>(null);
  const [error, setError] = useState("");
  const url = `/trips/${tripId}/stops/${stopId}/facts`;
  const load = () => api<{ facts: Fact[] }>(url).then((r) => setFacts(r.facts));
  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, [url]);
  const report = (key: string, value: string) => api(url, "PUT", { key, value }).then(load).then(() => setError("")).catch((err: Error) => setError(err.message));
  return (
    <details>
      <summary className="cursor-pointer font-semibold">{t("Steps, toilets and seating")}</summary>
      <p className="text-sm text-neutral-600 my-2">{t("Reported by travellers. Have you been there? Tell others.")}</p>
      {error && <p className="error-text" role="alert">{t(error)}</p>}
      <dl className="space-y-2">
        {FACTS.map(([key, label, answers]) => {
          const fact = facts?.find((f) => f.key === key);
          const answer = answers.find(([value]) => value === fact?.value);
          return (
            <div key={key}>
              <dt>{t(label)}: {fact && answer ? t("{answer} (reported {date}, {agree} of {reports} agree)", { answer: t(answer[1]), date: moment(fact.reportedAt), agree: fact.agree, reports: fact.reports }) : t("not known")}</dt>
              <dd className="flex gap-2 mt-1">
                {answers.map(([value, text]) => <button key={value} type="button" className="chip" onClick={() => report(key, value)} aria-label={`${t(label)}: ${t(text)}`}>{t(text)}</button>)}
              </dd>
            </div>
          );
        })}
      </dl>
    </details>
  );
}
