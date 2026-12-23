import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { ISSUES } from "../content/messages";
import { useI18n } from "../i18n";
import type { Trip } from "../lib/types";

/** Says what the plan check found, in the language of the reader. */
export function useIssueText() {
  const { t, rupees } = useI18n();
  return ({ code, values, dayNumber }: Trip["issues"][number]) =>
    `${dayNumber ? `${t("Day {n}", { n: dayNumber })}: ` : ""}${t(ISSUES[code], { ...values, ...(typeof values.amount === "number" ? { amount: rupees(values.amount) } : {}) })}`;
}

export default function Issues({ issues }: { issues: Trip["issues"] }) {
  const { t } = useI18n();
  const text = useIssueText();
  const problems = issues.filter((i) => i.level === "problem");
  const checks = issues.filter((i) => i.level === "check");
  return (
    <section className={`card p-4 ${problems.length ? "border-danger-500" : ""}`} aria-label={t("Plan check")}>
      {problems.length ? (
        <>
          <h2 className="font-semibold flex items-center gap-2 mb-2"><AlertTriangle className="w-5 h-5 text-danger-600" aria-hidden="true" />{t("{n} problems to fix", { n: problems.length })}</h2>
          <ul className="list-disc pl-6 space-y-1">{problems.map((i, n) => <li key={n}>{text(i)}</li>)}</ul>
        </>
      ) : (
        <p className="font-semibold flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-success-600" aria-hidden="true" />{t("No problems found with times, distances or budget.")}</p>
      )}
      {checks.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-neutral-600">{t("{n} things to check yourself", { n: checks.length })}</summary>
          <ul className="list-disc pl-6 space-y-1 mt-1 text-neutral-600">{checks.map((i, n) => <li key={n}>{text(i)}</li>)}</ul>
        </details>
      )}
      <p className="text-sm text-neutral-500 mt-2">{t("Travel times are estimates from the distance, not live traffic.")}</p>
    </section>
  );
}
