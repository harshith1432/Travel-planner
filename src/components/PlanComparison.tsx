import { useState, useMemo } from "react";
import { Plus, Trash2, Wallet, ArrowRight, CheckCircle2 } from "lucide-react";

interface PlanComparisonProps {
  currentPlanType: string;
  currentDayByDay: any[];
  alternativePlans: any[];
  totalBudget: number;
  onImport: (fromPlanType: string, activityId: string, targetDayNumber: number) => void;
  onRemove: (activityId: string) => void;
}

export default function PlanComparison({
  currentPlanType,
  currentDayByDay,
  alternativePlans,
  totalBudget,
  onImport,
  onRemove,
}: PlanComparisonProps) {
  const dayNumbers = useMemo(() => currentDayByDay.map((d) => d.dayNumber), [currentDayByDay]);
  const [activeDay, setActiveDay] = useState(dayNumbers[0] || 1);

  const currentDay = useMemo(() => currentDayByDay.find((d) => d.dayNumber === activeDay), [currentDayByDay, activeDay]);
  const currentLocations = useMemo(() => new Set((currentDay?.activities || []).map((a: any) => a.location)), [currentDay]);

  const otherPlans = useMemo(() =>
    alternativePlans.filter((p) => p.planType !== currentPlanType)
  , [alternativePlans, currentPlanType]);

  return (
    <div className="card card-elevated p-6 animate-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="font-display font-semibold text-neutral-900">Compare Plans</h3>
          <p className="text-sm text-neutral-500 mt-1">
            See what each plan includes for Day {activeDay}. Add activities from other plans or remove from yours.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select day">
          {dayNumbers.map((d) => (
            <button
              key={d}
              onClick={() => setActiveDay(d)}
              role="tab"
              aria-selected={activeDay === d}
              className={`btn btn-sm transition-all ${
                activeDay === d ? "btn-primary" : "btn-secondary"
              }`}
            >
              Day {d}
            </button>
          ))}
        </div>
      </div>

      {/* Plan Columns */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-[1fr_repeat(2,1fr)] gap-4">
        {/* Current Plan */}
        <div className="card p-5 border-2 border-primary-200 bg-primary-25/50 relative">
          <div className="absolute top-3 right-3">
            <span className="badge badge-primary text-xs">Current</span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <span className="badge badge-primary">My Plan ({currentPlanType})</span>
            <span className="text-sm font-semibold text-neutral-700 flex items-center gap-1">
              <Wallet className="w-4 h-4" />
              ₹{totalBudget.toLocaleString()}
            </span>
          </div>

          <ul className="space-y-2" role="list" aria-label="Current plan activities">
            {(currentDay?.activities || [])
              .filter((a: any) => a.type !== "Transport")
              .map((a: any) => (
                <li key={a.id} className="card p-3 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{a.location}</p>
                    <p className="text-xs text-neutral-500 font-mono">{a.time} · ₹{a.cost.toLocaleString()}</p>
                  </div>
                  <button
                    onClick={() => onRemove(a.id)}
                    className="btn btn-ghost btn-sm p-2 rounded-xl text-danger-600 hover:bg-danger-50"
                    aria-label="Remove from my plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
          </ul>
        </div>

        {/* Alternative Plans */}
        {otherPlans.map((plan) => {
          const day = plan.dayByDay.find((d: any) => d.dayNumber === activeDay);
          const activities = (day?.activities || []).filter((a: any) => a.type !== "Transport");

          return (
            <div key={plan.planType} className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="font-semibold text-neutral-900">Plan {plan.planType}</span>
                  <span className="text-sm text-neutral-500 ml-2">{plan.planName}</span>
                </div>
                <span className="text-sm font-semibold text-neutral-700">₹{plan.estimatedTotalCost.toLocaleString()}</span>
              </div>

              <ul className="space-y-2" role="list" aria-label={`Plan ${plan.planType} activities`}>
                {activities.map((a: any) => {
                  const alreadyIncluded = currentLocations.has(a.location);
                  return (
                    <li key={a.id} className="card p-3 flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium truncate ${alreadyIncluded ? "text-primary-600" : "text-neutral-900"}`}>
                          {a.location}
                        </p>
                        <p className="text-xs text-neutral-500 font-mono">{a.time} · ₹{a.cost.toLocaleString()}</p>
                      </div>

                      {alreadyIncluded ? (
                        <span className="badge badge-success gap-1.5 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          In my plan
                        </span>
                      ) : (
                        <button
                          onClick={() => onImport(plan.planType, a.id, activeDay)}
                          className="btn btn-primary btn-sm p-2 rounded-xl gap-1.5 shrink-0"
                          aria-label="Add to my plan"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      {otherPlans.length === 0 && (
        <div className="card p-8 text-center border-2 border-dashed border-neutral-200">
          <Wallet className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <p className="font-medium text-neutral-900">No alternative plans to compare</p>
          <p className="text-sm text-neutral-500 mt-1">Generate alternative itineraries to see different options</p>
        </div>
      )}
    </div>
  );
}