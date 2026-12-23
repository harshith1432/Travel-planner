import { useState } from "react";
import { todayInIndia } from "../../shared/dates";
import ComfortFields from "../components/ComfortFields";
import { Button, Check, Field, Modal, NumberField, Select } from "../components/ui";
import { PACES, WAKE_TIMES } from "../content/messages";
import { useI18n } from "../i18n";
import type { TripContext } from "./useTrip";

export default function SettingsDialog({ trip, change, busy, onClose }: TripContext & { onClose: () => void }) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    startDate: trip.startDate ?? "",
    travelersCount: trip.travelersCount as number | null,
    roomsCount: trip.roomsCount as number | null,
    totalBudget: trip.totalBudget as number | null,
    hasStay: trip.hasStay,
    pace: trip.pace,
    wakeTimePreference: trip.wakeTimePreference,
    comfort: trip.comfort,
  });
  const set = (changes: Partial<typeof form>) => setForm((current) => ({ ...current, ...changes }));

  const save = async (replan: boolean) => {
    const { startDate, ...rest } = form;
    // A trip that has already started keeps its old date without being checked again.
    const body = { ...rest, ...(startDate !== (trip.startDate ?? "") ? { startDate: startDate || null } : {}) };
    if (!(await change("", "PATCH", body))) return;
    if (replan && !(await change("/replan"))) return;
    onClose();
  };
  return (
    <Modal title={t("Dates and settings")} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(false); }}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t("First day")} type="date" min={form.startDate === trip.startDate ? undefined : todayInIndia()} value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
          <NumberField label={t("Budget for everyone together (₹)")} required min={500} max={10000000} step="any" value={form.totalBudget} onValue={(totalBudget) => set({ totalBudget })} />
          <NumberField label={t("Number of people")} required min={1} max={30} value={form.travelersCount} onValue={(travelersCount) => set({ travelersCount })} />
          <NumberField label={t("Number of rooms")} required min={1} max={20} value={form.roomsCount} onValue={(roomsCount) => set({ roomsCount })} />
          <Select label={t("Pace")} value={form.pace} onChange={(e) => set({ pace: e.target.value as typeof form.pace })} options={PACES.map(([v, text]) => [v, t(text)] as const)} />
          <Select label={t("Start of the day")} value={form.wakeTimePreference} onChange={(e) => set({ wakeTimePreference: e.target.value as typeof form.wakeTimePreference })} options={WAKE_TIMES.map(([v, text]) => [v, t(text)] as const)} />
        </div>
        <Check label={t("I already have a free place to stay")} checked={form.hasStay} onChange={(hasStay) => set({ hasStay })} />
        <h3 className="font-semibold">{t("Comfort and food")}</h3>
        <ComfortFields personal={trip.role === "owner"} value={form.comfort} onChange={(comfort) => set({ comfort })} />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" kind="primary" busy={busy}>{t("Save and keep my stops")}</Button>
          <Button busy={busy} onClick={(e) => e.currentTarget.form!.reportValidity() && void save(true)}>{t("Save and make new plans")}</Button>
        </div>
      </form>
    </Modal>
  );
}
