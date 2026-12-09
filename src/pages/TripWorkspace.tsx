import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Compass, ArrowLeft, Check, Star, ChevronDown, MapPin, Wallet, Users, ShieldAlert, Layers, Calendar } from "lucide-react";
import MapVisualizer from "../components/MapVisualizer";
import ItineraryTimeline from "../components/ItineraryTimeline";
import BudgetDashboard from "../components/BudgetDashboard";
import CompanionFinder from "../components/CompanionFinder";
import SafetySOSPanel from "../components/SafetySOSPanel";
import LiveTripGuide from "../components/LiveTripGuide";
import LiveTripMode from "../components/LiveTripMode";
import HotelSection from "../components/HotelSection";
import PlanComparison from "../components/PlanComparison";
import { buildBookingLink } from "../lib/bookingLinks";
import Header from "../components/Header";
import { useToaster } from "../components/Toaster";

type Tab = "itinerary" | "guide" | "companions" | "budget" | "safety" | "compare";

interface TripData {
  id: string;
  currentLocation: string;
  destination: string;
  totalBudget: number;
  durationDays: number;
  estimatedTotalCost: number;
  remainingBudget: number;
  status: string;
  planName: string;
  createdAt: string;
  planType: string;
  dayByDay: any[];
  hotelOptions: any[];
  alternativePlans: any[];
  alerts: any[];
  budgetOptimization: { suggestions: any[] };
}

export default function TripWorkspace() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToaster();
  const [trip, setTrip] = useState<TripData | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [companionsData, setCompanionsData] = useState<any>({ companions: [], matches: [], messages: [] });
  const [safety, setSafety] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>("itinerary");
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [savingsLoading, setSavingsLoading] = useState<string | null>(null);
  const [applyAlertLoading, setApplyAlertLoading] = useState<string | null>(null);
  const [planSelectorOpen, setPlanSelectorOpen] = useState(false);

  const fetchTrip = useCallback(async () => {
    const res = await fetch(`/api/trips/${id}`);
    const data = await res.json();
    setTrip(data.trip);
  }, [id]);

  const fetchExpenses = useCallback(async () => {
    const res = await fetch(`/api/trips/${id}/expenses`);
    const data = await res.json();
    setExpenses(data.expenses || []);
  }, [id]);

  const fetchCompanions = useCallback(async () => {
    const res = await fetch("/api/companions");
    setCompanionsData(await res.json());
  }, []);

  const fetchSafety = useCallback(async () => {
    const res = await fetch("/api/safety");
    const data = await res.json();
    setSafety(data.safety);
  }, []);

  useEffect(() => {
    fetchTrip();
    fetchExpenses();
    fetchCompanions();
    fetchSafety();
  }, [fetchTrip, fetchExpenses, fetchCompanions, fetchSafety]);

  const handleSelectPlan = async (planType: string) => {
    const res = await fetch(`/api/trips/${id}/select-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planType }),
    });
    const data = await res.json();
    if (data.trip) setTrip(data.trip);
    setPlanSelectorOpen(false);
  };

  const handleBookItem = async (activity: any) => {
    setBookingLoading(activity.id);
    const type = activity.type === "Hotel" ? "Hotel" : "Activity";
    const link = buildBookingLink({ type, name: activity.location, city: trip?.destination });
    window.open(link, "_blank", "noopener,noreferrer");
    try {
      await fetch(`/api/trips/${id}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: activity.activity,
          provider: type === "Hotel" ? "Booking.com" : "Google Maps",
          cost: activity.cost,
          bookingLinkUrl: link,
          activityId: activity.id,
        }),
      });
      await Promise.all([fetchTrip(), fetchExpenses()]);
      toast({ type: "success", title: "Booking opened", message: `${activity.activity} opened in new tab` });
    } catch {
      toast({ type: "error", title: "Booking failed", message: "Could not record booking" });
    } finally {
      setBookingLoading(null);
    }
  };

  const handleApplySavings = async (suggestionText: string) => {
    setSavingsLoading(suggestionText);
    try {
      await fetch(`/api/trips/${id}/budget/apply-savings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suggestionText }),
      });
      await fetchTrip();
      toast({ type: "success", title: "Savings applied", message: "Budget updated with cheaper alternative" });
    } catch {
      toast({ type: "error", title: "Failed to apply", message: "Could not apply savings suggestion" });
    } finally {
      setSavingsLoading(null);
    }
  };

  const handleImportActivity = async (fromPlanType: string, activityId: string, targetDayNumber: number) => {
    await fetch(`/api/trips/${id}/activities/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromPlanType, activityId, targetDayNumber }),
    });
    await fetchTrip();
    toast({ type: "success", title: "Activity imported", message: "Added to your current plan" });
  };

  const handleRemoveActivity = async (activityId: string) => {
    await fetch(`/api/trips/${id}/activities/${activityId}`, { method: "DELETE" });
    await fetchTrip();
    toast({ type: "success", title: "Activity removed" });
  };

  const handleApplyAlert = async (alertId: string) => {
    setApplyAlertLoading(alertId);
    try {
      await fetch(`/api/trips/${id}/alerts/${alertId}/apply`, { method: "POST" });
      await fetchTrip();
      toast({ type: "success", title: "Alert applied", message: "Itinerary updated" });
    } catch {
      toast({ type: "error", title: "Failed to apply alert" });
    } finally {
      setApplyAlertLoading(null);
    }
  };

  const handleAddManualExpense = async (title: string, amount: number, category: any) => {
    await fetch(`/api/trips/${id}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, amount, category, paymentMethod: "UPI" }),
    });
    await fetchExpenses();
    toast({ type: "success", title: "Expense added", message: `₹${amount} logged under ${category}` });
  };

  const handleToggleSOS = async (active: boolean) => {
    const res = await fetch("/api/safety/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    const data = await res.json();
    setSafety(data.safety);
    toast({ type: active ? "warning" : "success", title: active ? "SOS activated" : "SOS deactivated" });
  };

  const handleToggleLocationShare = async (shareLocation: boolean) => {
    const res = await fetch("/api/safety/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shareLocation }),
    });
    const data = await res.json();
    setSafety(data.safety);
  };

  const handleMatchAction = async (companionId: string, action: "request" | "accept" | "reject") => {
    await fetch(`/api/companions/${companionId}/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await fetchCompanions();
  };

  const handleSendMessage = async (companionId: string, text: string) => {
    await fetch(`/api/companions/${companionId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    await fetchCompanions();
    setTimeout(fetchCompanions, 1800);
  };

  if (!trip) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: "itinerary", label: "Itinerary", icon: Calendar },
    { id: "guide", label: "Live Guide", icon: MapPin },
    { id: "companions", label: "Companions", icon: Users },
    { id: "budget", label: "Budget", icon: Wallet },
    { id: "safety", label: "Safety", icon: ShieldAlert },
    { id: "compare", label: "Compare", icon: Layers },
  ];

  const firstActivity = trip.dayByDay?.[0]?.activities?.[0];
  const secondActivity = trip.dayByDay?.[0]?.activities?.[1];

  const spentPct = Math.min(100, Math.round((trip.estimatedTotalCost / trip.totalBudget) * 100));
  const budgetStatus = spentPct > 90 ? "danger" : spentPct > 75 ? "warning" : "success";

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header
        showBack
        backHref="/dashboard"
        title={`${trip.currentLocation} → ${trip.destination}`}
        subtitle={`${trip.durationDays} days • ${trip.planName} • ₹${trip.estimatedTotalCost.toLocaleString()} / ₹${trip.totalBudget.toLocaleString()}`}
        actions={
          <>
            {trip.alternativePlans?.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setPlanSelectorOpen(!planSelectorOpen)}
                  className="btn btn-secondary btn-sm gap-2"
                  aria-expanded={planSelectorOpen}
                  aria-haspopup="true"
                >
                  <Layers className="w-4 h-4" />
                  Plan {trip.planType}
                  <ChevronDown className="w-4 h-4" />
                </button>
                {planSelectorOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-surface border border-neutral-200 rounded-2xl shadow-xl overflow-hidden animate-scale-in z-50">
                    {trip.alternativePlans.map((plan: any) => (
                      <button
                        key={plan.planType}
                        onClick={() => handleSelectPlan(plan.planType)}
                        className={`w-full text-left p-4 hover:bg-neutral-50 transition-colors ${
                          plan.planType === trip.planType ? "bg-primary-25" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-neutral-900">{plan.planName}</span>
                          {plan.planType === trip.planType && <Check className="w-4 h-4 text-primary-600" />}
                        </div>
                        <p className="text-sm text-neutral-500 mt-1">₹{plan.estimatedTotalCost.toLocaleString()} • Score: {plan.overallScore}/100</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Budget Indicator */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-100">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: `var(--color-${budgetStatus}-500)` }} />
              <span className="text-sm font-semibold text-neutral-700">{spentPct}% used</span>
            </div>
          </>
        }
      />

      <main className="container-page py-6" style={{ maxWidth: "90rem" }}>
        {/* Tab Bar */}
        <div className="mb-6 overflow-hidden">
          <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-4 px-4" role="tablist" aria-label="Trip sections">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                role="tab"
                aria-selected={activeTab === t.id}
                className={`btn whitespace-nowrap gap-2 transition-all ${
                  activeTab === t.id
                    ? "btn-primary"
                    : "btn-secondary"
                }`}
              >
                <t.icon className="w-4 h-4" aria-hidden="true" />
                {t.label}
                {t.badge && <span className="badge badge-primary text-xs">{t.badge}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Panels */}
        {activeTab === "itinerary" && (
          <div className="grid lg:grid-cols-12 gap-6 animate-in" role="tabpanel" aria-label="Itinerary">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <ItineraryTimeline
                dayByDay={trip.dayByDay}
                onBookItem={handleBookItem}
                bookingLoading={bookingLoading}
              />
              <HotelSection
                hotel={trip.hotelOptions?.[0] || null}
                city={trip.destination}
                nights={Math.max(1, trip.durationDays - 1)}
              />
            </div>
            <div className="lg:col-span-5">
              <div className="sticky top-24">
                <MapVisualizer
                  currentLocation={trip.currentLocation}
                  destination={trip.destination}
                  dayByDay={trip.dayByDay}
                  safetyContacts={safety?.contacts || []}
                  companions={companionsData.companions}
                  sosActive={safety?.isSOSActive || false}
                  hotel={trip.hotelOptions?.[0] || null}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "guide" && (
          <div className="flex flex-col gap-6 animate-in" role="tabpanel" aria-label="Live Guide">
            <LiveTripMode activities={trip.dayByDay?.[0]?.activities || []} />
            <LiveTripGuide
              alerts={trip.alerts || []}
              currentStop={firstActivity?.location || trip.currentLocation}
              nextStop={secondActivity?.location || trip.destination}
              onApplyAlert={handleApplyAlert}
              applyAlertLoading={applyAlertLoading}
            />
          </div>
        )}

        {activeTab === "companions" && (
          <div className="animate-in" role="tabpanel" aria-label="Companions">
            <CompanionFinder
              companions={companionsData.companions}
              matches={companionsData.matches}
              messages={companionsData.messages}
              onMatchAction={handleMatchAction}
              onSendMessage={handleSendMessage}
            />
          </div>
        )}

        {activeTab === "budget" && (
          <div className="animate-in" role="tabpanel" aria-label="Budget">
            <BudgetDashboard
              totalBudget={trip.totalBudget}
              estimatedCost={trip.estimatedTotalCost}
              remainingBudget={trip.remainingBudget}
              expenses={expenses}
              suggestions={trip.budgetOptimization?.suggestions || []}
              onApplySavings={handleApplySavings}
              savingsLoading={savingsLoading}
              onAddManualExpense={handleAddManualExpense}
            />
          </div>
        )}

        {activeTab === "safety" && safety && (
          <div className="animate-in" role="tabpanel" aria-label="Safety">
            <SafetySOSPanel
              isSOSActive={safety.isSOSActive}
              liveLocationShared={safety.liveLocationShared}
              contacts={safety.contacts}
              nearestSafeZone={safety.nearestSafeZone}
              onToggleSOS={handleToggleSOS}
              onToggleLocationShare={handleToggleLocationShare}
            />
          </div>
        )}

        {activeTab === "compare" && (
          <div className="animate-in" role="tabpanel" aria-label="Compare Plans">
            <PlanComparison
              currentPlanType={trip.planType}
              currentDayByDay={trip.dayByDay || []}
              alternativePlans={trip.alternativePlans || []}
              totalBudget={trip.totalBudget}
              onImport={handleImportActivity}
              onRemove={handleRemoveActivity}
            />
          </div>
        )}
      </main>
    </div>
  );
}