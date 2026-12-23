import { useState } from "react";
import { addDays, todayInIndia } from "../../shared/dates";
import { Button, Check, Field, NumberField, Outside, Section, Select } from "../components/ui";
import { MODES } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { RAIL_BOOKING, RAIL_ENQUIRY } from "../lib/links";
import type { Leg, Trip } from "../lib/types";
import type { TripContext } from "./useTrip";

const STATUSES = [["planned", msg("Not booked yet")], ["waitlisted", msg("Waitlisted or RAC")], ["confirmed", msg("Confirmed")], ["failed", msg("Not confirmed or cancelled")]] as const;

export default function TravelTab(context: TripContext) {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      <p className="text-neutral-600">
        {t("Type in your train, bus or flight. The first and last day then fit around it.")}{" "}
        {t("We cannot see live train status or book tickets. Use the official sites:")} <Outside href={RAIL_BOOKING}>IRCTC</Outside>, <Outside href={RAIL_ENQUIRY}>{t("train enquiry")}</Outside>.
      </p>
      {(["outbound", "return"] as const).map((direction) => <LegCard key={direction} {...context} direction={direction} leg={context.trip.legs.find((l) => l.direction === direction)} />)}
    </div>
  );
}

function blank(trip: Trip, direction: "outbound" | "return") {
  const ends = [trip.currentLocation, trip.destination];
  const [fromPlace, toPlace] = direction === "outbound" ? ends : ends.reverse();
  return { mode: "Train", number: "", fromPlace, toPlace, departAt: "", arriveAt: "", status: "planned", cost: 0 as number | null, decideBy: "", usingBackup: false };
}
const NO_BACKUP = { mode: "Bus", number: "", departAt: "", arriveAt: "", cost: 0 as number | null };

function LegCard({ trip, direction, leg, canEdit, change, busy }: TripContext & { direction: "outbound" | "return"; leg?: Leg }) {
  const { t, rupees, moment, date } = useI18n();
  const [editing, setEditing] = useState(false);
  const title = direction === "outbound" ? t("Going there") : t("Coming back");
  if (editing) return <LegForm trip={trip} direction={direction} leg={leg} busy={busy} title={title} change={change} onClose={() => setEditing(false)} />;
  if (!leg) return <Section title={title} action={canEdit && <Button onClick={() => setEditing(true)}>{t("Add")}</Button>}><p className="text-neutral-600">{t("Nothing yet.")}</p></Section>;

  const needsBackup = (leg.status === "waitlisted" || leg.status === "failed") && !leg.usingBackup;
  const { id: _id, direction: _direction, ...body } = leg;
  const switchTo = (usingBackup: boolean) => change(`/legs/${direction}`, "PUT", { ...body, usingBackup });
  const describe = (l: { mode: string; number: string; departAt: string | null; arriveAt: string | null; cost: number }) => (
    <p>
      <strong>{t(MODES[l.mode] ?? l.mode)} {l.number}</strong>
      {(l.departAt || l.arriveAt) && <span className="block">{l.departAt ? moment(l.departAt) : "?"} → {l.arriveAt ? moment(l.arriveAt) : "?"}</span>}
      {l.cost > 0 && <span className="block">{t("{amount} for everyone", { amount: rupees(l.cost) })}</span>}
    </p>
  );
  return (
    <Section title={title} action={canEdit && <Button onClick={() => setEditing(true)}>{t("Edit")}</Button>}>
      <p className="text-neutral-600">{leg.fromPlace} → {leg.toPlace} · {t(STATUSES.find(([v]) => v === leg.status)![1])}</p>
      <div className={leg.usingBackup ? "opacity-60 line-through" : ""}>{describe(leg)}</div>
      {needsBackup && (
        <div className="mt-3 p-3 rounded-xl bg-warning-50" role={leg.status === "failed" ? "alert" : undefined}>
          <p className="font-semibold">{leg.status === "failed" ? t("This ticket did not work out.") : leg.decideBy ? (leg.decideBy <= todayInIndia() ? t("Decide now: is the ticket confirmed?") : t("Decide by {date}", { date: date(leg.decideBy) })) : t("Set a date by which you will decide.")}</p>
          {!leg.backup && <p>{t("Add a Plan B: a bus, another train or a nearby station.")}</p>}
        </div>
      )}
      {leg.backup && (
        <div className="mt-3 border border-neutral-200 rounded-xl p-3">
          <p className="text-sm text-neutral-500">{leg.usingBackup ? t("Plan B, in use") : t("Plan B")}</p>
          {describe(leg.backup)}
          {canEdit && <Button small className="mt-2" busy={busy} onClick={() => switchTo(!leg.usingBackup)}>{leg.usingBackup ? t("Go back to the first ticket") : t("Switch to Plan B")}</Button>}
        </div>
      )}
      {canEdit && <Button small kind="ghost" className="mt-3 text-danger-600" busy={busy} onClick={() => change(`/legs/${direction}`, "DELETE")}>{t("Remove")}</Button>}
    </Section>
  );
}

function LegForm({ trip, direction, leg, title, busy, change, onClose }: { trip: Trip; direction: "outbound" | "return"; leg?: Leg; title: string; onClose: () => void } & Pick<TripContext, "busy" | "change">) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => (leg ? { ...leg, departAt: leg.departAt ?? "", arriveAt: leg.arriveAt ?? "", decideBy: leg.decideBy ?? "", cost: leg.cost as number | null } : blank(trip, direction)));
  const [backup, setBackup] = useState(() => (leg?.backup ? { ...leg.backup, departAt: leg.backup.departAt ?? "", arriveAt: leg.backup.arriveAt ?? "", cost: leg.backup.cost as number | null } : null));
  const day = trip.startDate && (direction === "outbound" ? trip.startDate : addDays(trip.startDate, trip.durationDays - 1));
  const times = <T extends typeof NO_BACKUP>(value: T, set: (next: T) => void) => (
    <div className="grid sm:grid-cols-2 gap-4">
      <Select label={t("Travel by")} value={value.mode} onChange={(e) => set({ ...value, mode: e.target.value })} options={["Train", "Bus", "Flight", "Car"].map((m) => [m, t(MODES[m])] as const)} />
      <Field label={t("Number or name")} maxLength={60} value={value.number} onChange={(e) => set({ ...value, number: e.target.value })} />
      <Field label={t("Leaves")} type="datetime-local" value={value.departAt} onChange={(e) => set({ ...value, departAt: e.target.value })} />
      <Field label={t("Arrives")} type="datetime-local" value={value.arriveAt} onChange={(e) => set({ ...value, arriveAt: e.target.value })} />
      <NumberField label={t("Cost for everyone (₹)")} min={0} value={value.cost} onValue={(cost) => set({ ...value, cost })} />
    </div>
  );
  const clean = (v: typeof NO_BACKUP) => ({ mode: v.mode, number: v.number, departAt: v.departAt || null, arriveAt: v.arriveAt || null, cost: v.cost ?? 0 });
  const save = async () => {
    const body = { ...clean(form), fromPlace: form.fromPlace, toPlace: form.toPlace, status: form.status, decideBy: form.decideBy || null, backup: backup && clean(backup), usingBackup: backup ? form.usingBackup : false };
    if (await change(`/legs/${direction}`, "PUT", body)) onClose();
  };
  return (
    <Section title={title}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {day && !leg && <p className="text-sm text-neutral-600">{t("Tip: a night train may leave the day before your trip starts.")}</p>}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t("From")} required maxLength={80} value={form.fromPlace} onChange={(e) => setForm({ ...form, fromPlace: e.target.value })} />
          <Field label={t("To")} required maxLength={80} value={form.toPlace} onChange={(e) => setForm({ ...form, toPlace: e.target.value })} />
        </div>
        {times(form, setForm)}
        <Select label={t("Ticket")} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={STATUSES.map(([v, text]) => [v, t(text)] as const)} />
        {form.status === "waitlisted" && <Field label={t("Decide by")} hint={t("It goes into your calendar file.")} type="date" value={form.decideBy} onChange={(e) => setForm({ ...form, decideBy: e.target.value })} />}
        <Check label={t("Add a Plan B")} checked={backup !== null} onChange={(on) => setBackup(on ? NO_BACKUP : null)} />
        {backup && times(backup, setBackup)}
        <div className="flex gap-3">
          <Button type="submit" kind="primary" busy={busy}>{t("Save")}</Button>
          <Button onClick={onClose}>{t("Cancel")}</Button>
        </div>
      </form>
    </Section>
  );
}
