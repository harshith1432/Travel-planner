import type { Comfort } from "../../server/planning/types";
import { DIETS } from "../content/messages";
import { useI18n } from "../i18n";
import { Check, Field, Select } from "./ui";

/** `personal` is off for people who cannot see the trip owner's health details. */
export default function ComfortFields({ value, onChange, personal = true }: { value: Comfort; onChange: (value: Comfort) => void; personal?: boolean }) {
  const { t } = useI18n();
  const set = (changes: Partial<Comfort>) => onChange({ ...value, ...changes });
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Select
        label={t("Longest walk at one time")}
        value={value.maxWalkMeters ?? ""}
        onChange={(e) => set({ maxWalkMeters: e.target.value ? Number(e.target.value) : null })}
        options={[["", t("No limit")], ...[200, 500, 1000].map((m) => [String(m), t("{n} m", { n: m })] as const)]}
      />
      <Select label={t("Food rules")} value={value.diet} onChange={(e) => set({ diet: e.target.value as Comfort["diet"] })} options={DIETS.map(([v, text]) => [v, t(text)] as const)} />
      <Select
        label={t("Break and toilet stop")}
        value={value.breakEveryMinutes ?? ""}
        onChange={(e) => set({ breakEveryMinutes: e.target.value ? Number(e.target.value) : null })}
        options={[["", t("Not planned")], ...[90, 120, 180].map((m) => [String(m), t("Every {n} minutes", { n: m })] as const)]}
      />
      {personal && <Field label={t("Allergies")} hint={t("Shown to you at meals. We cannot know if food is safe.")} maxLength={200} value={value.allergies} onChange={(e) => set({ allergies: e.target.value })} />}
      <div>
        <Check label={t("Avoid places with many steps")} checked={value.avoidStairs} onChange={(avoidStairs) => set({ avoidStairs })} />
        <Check label={t("Rest after lunch")} checked={value.restAfterLunch} onChange={(restAfterLunch) => set({ restAfterLunch })} />
      </div>
      {personal && (
        <Field
          label={t("Reminder times, for example for medicine")}
          hint={t("Like 08:00, 20:00. They go into the calendar file.")}
          defaultValue={value.reminders.join(", ")}
          onChange={(e) => set({ reminders: e.target.value.split(/[,\s]+/).filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)).slice(0, 6) })}
        />
      )}
    </div>
  );
}
