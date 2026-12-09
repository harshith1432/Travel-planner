import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Compass, ArrowLeft, Check, Star } from "lucide-react";
import MapVisualizer from "../components/MapVisualizer";
import ItineraryTimeline from "../components/ItineraryTimeline";
import BudgetDashboard from "../components/BudgetDashboard";
import CompanionFinder from "../components/CompanionFinder";
import SafetySOSPanel from "../components/SafetySOSPanel";
import LiveTripGuide from "../components/LiveTripGuide";
import { buildBookingLink } from "../lib/bookingLinks";

type Tab = "itinerary" | "guide" | "companions" | "budget" | "safety";

export default function TripWorkspace() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [companionsData, setCompanionsData] = useState<any>({ companions: [], matches: [], messages: [] });
  const [safety, setSafety] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>("itinerary");
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [savingsLoading, setSavingsLoading] = useState<string | null>(null);
  const [applyAlertLoading, setApplyAlertLoading] = useState<string | null>(null);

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
  };

  const handleBookItem = async (activity: any) => {
    setBookingLoading(activity.id);
    const type = activity.type === "Hotel" ? "Hotel" : "Activity";
    const link = buildBookingLink({ type, name: activity.location, city: trip.destination });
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
    } finally {
      setSavingsLoading(null);
    }
  };

  const handleApplyAlert = async (alertId: string) => {
    setApplyAlertLoading(alertId);
    try {
      await fetch(`/api/trips/${id}/alerts/${alertId}/apply`, { method: "POST" });
      await fetchTrip();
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
  };

  const handleToggleSOS = async (active: boolean) => {
    const res = await fetch("/api/safety/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    const data = await res.json();
    setSafety(data.safety);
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
      <div className="min-h-screen bg-sand-100 flex items-center justify-center">
        <Compass className="w-6 h-6 text-primary-500 animate-spin" />
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "itinerary", label: "Itinerary" },
    { id: "guide", label: "Live Guide" },
    { id: "companions", label: "Companions" },
    { id: "budget", label: "Budget" },
    { id: "safety", label: "Safety" },
  ];

  const firstActivity = trip.dayByDay?.[0]?.activities?.[0];
  const secondActivity = trip.dayByDay?.[0]?.activities?.[1];

  return (
    <div className="min-h-screen bg-sand-100">
      <header className="bg-white border-b border-sand-300 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:h-16 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
          <div className="flex items-center justify-between w-full sm:w-auto gap-3">
            <Link to="/dashboard" className="flex items-center gap-1.5 text-sm text-secondary-500 hover:text-secondary-800 flex-shrink-0">
              <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span className="sm:hidden text-xs font-mono text-primary-600 bg-primary-50 px-2.5 py-1 rounded-md">{trip.planName}</span>
          </div>
          <h1 className="font-display font-semibold text-secondary-800 text-sm sm:text-base">
            {trip.currentLocation} → {trip.destination}
          </h1>
          <span className="hidden sm:inline text-xs font-mono text-primary-600 bg-primary-50 px-2.5 py-1 rounded-md">{trip.planName}</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {trip.alternativePlans?.length > 0 && (
          <div className="mb-8">
            <h2 className="font-display text-lg font-semibold text-secondary-800 mb-3">Choose your plan</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {trip.alternativePlans.map((plan: any) => {
                const isActive = plan.planType === trip.planType;
                return (
                  <button
                    key={plan.planType}
                    onClick={() => handleSelectPlan(plan.planType)}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      isActive ? "border-primary-400 bg-primary-50" : "border-sand-300 bg-white hover:border-primary-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-secondary-700">Plan {plan.planType}</span>
                      {isActive && <Check className="w-4 h-4 text-primary-600" />}
                    </div>
                    <p className="text-sm font-semibold text-secondary-800">{plan.planName}</p>
                    <p className="text-xs text-secondary-400 mt-1 flex items-center gap-1">
                      <Star className="w-3 h-3 text-primary-400" /> {plan.overallScore}/100
                    </p>
                    <p className="text-xs font-mono text-secondary-500 mt-1.5">₹{plan.estimatedTotalCost}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto mb-6 pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === t.id ? "bg-secondary-800 text-white" : "bg-white text-secondary-600 border border-sand-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "itinerary" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <ItineraryTimeline dayByDay={trip.dayByDay} onBookItem={handleBookItem} bookingLoading={bookingLoading} />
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
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "guide" && (
          <LiveTripGuide
            alerts={trip.alerts || []}
            currentStop={firstActivity?.location || trip.currentLocation}
            nextStop={secondActivity?.location || trip.destination}
            onApplyAlert={handleApplyAlert}
            applyAlertLoading={applyAlertLoading}
          />
        )}

        {activeTab === "companions" && (
          <CompanionFinder
            companions={companionsData.companions}
            matches={companionsData.matches}
            messages={companionsData.messages}
            onMatchAction={handleMatchAction}
            onSendMessage={handleSendMessage}
          />
        )}

        {activeTab === "budget" && (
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
        )}

        {activeTab === "safety" && safety && (
          <SafetySOSPanel
            isSOSActive={safety.isSOSActive}
            liveLocationShared={safety.liveLocationShared}
            contacts={safety.contacts}
            nearestSafeZone={safety.nearestSafeZone}
            onToggleSOS={handleToggleSOS}
            onToggleLocationShare={handleToggleLocationShare}
          />
        )}
      </main>
    </div>
  );
}
