import { useParams, useSearchParams } from "react-router-dom";
import { Failure, Loading } from "../components/ui";
import { msg, useI18n } from "../i18n";
import BudgetTab from "../trip/BudgetTab";
import GroupTab from "../trip/GroupTab";
import GuideTab from "../trip/GuideTab";
import PlanTab from "../trip/PlanTab";
import SafetyTab from "../trip/SafetyTab";
import SpendingTab from "../trip/SpendingTab";
import TodayTab from "../trip/TodayTab";
import TravelTab from "../trip/TravelTab";
import { useTrip } from "../trip/useTrip";

const TABS = [
  ["plan", msg("Plan"), PlanTab],
  ["today", msg("Today"), TodayTab],
  ["budget", msg("Budget"), BudgetTab],
  ["spending", msg("Spending"), SpendingTab],
  ["travel", msg("Tickets"), TravelTab],
  ["group", msg("Group"), GroupTab],
  ["guide", msg("Guide"), GuideTab],
  ["safety", msg("Safety"), SafetyTab],
] as const;

export default function TripWorkspace() {
  const { t, date, moment } = useI18n();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { trip, error, savedAt, busy, change, reload } = useTrip(id!);

  if (error) return <Failure message={error} onRetry={reload} />;
  if (!trip) return <Loading />;
  const [key, , Tab] = TABS.find(([name]) => name === params.get("tab")) ?? TABS[0];
  const context = { trip, savedAt, busy, change, reload, canEdit: trip.role !== "viewer" && !savedAt };
  return (
    <>
      <div className="mb-4">
        <h1 className="font-display text-2xl font-semibold">{trip.place?.name ?? trip.destination}</h1>
        <p className="text-neutral-600">
          {trip.startDate ? date(trip.startDate) : t("No dates yet")} · {t("{n} days", { n: trip.durationDays })} · {t("{n} people", { n: trip.travelersCount })}
        </p>
      </div>
      {savedAt && (
        <p className="card p-3 mb-4 bg-warning-50" role="status">
          {t("You are offline. This copy was saved on {time}. You can read it but not change it.", { time: moment(savedAt) })}
        </p>
      )}
      <nav aria-label={t("Parts of the trip")} className="no-print flex gap-1 overflow-x-auto border-b border-neutral-200 mb-5 -mx-4 px-4">
        {TABS.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-current={name === key ? "page" : undefined}
            ref={name === key ? (button) => button?.scrollIntoView({ block: "nearest", inline: "nearest" }) : undefined}
            onClick={() => setParams({ tab: name })}
            className={`px-3 py-3 whitespace-nowrap border-b-3 -outline-offset-3 ${name === key ? "border-primary-600 text-primary-700 font-semibold" : "border-transparent text-neutral-600 hover:text-neutral-900"}`}
          >
            {t(label)}
          </button>
        ))}
      </nav>
      <Tab key={trip.id} {...context} />
    </>
  );
}
