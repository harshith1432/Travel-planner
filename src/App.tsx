/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Compass,
  Wallet,
  Users,
  ShieldAlert,
  Navigation,
  RefreshCw,
  Layers,
  MapPin,
  Calendar,
  ChevronRight,
  TrendingDown,
  Info,
  CheckCircle,
  Clock,
} from "lucide-react";
import MapVisualizer from "./components/MapVisualizer";
import ItineraryTimeline from "./components/ItineraryTimeline";
import BudgetDashboard from "./components/BudgetDashboard";
import CompanionFinder from "./components/CompanionFinder";
import SafetySOSPanel from "./components/SafetySOSPanel";
import LiveTripGuide from "./components/LiveTripGuide";

export default function App() {
  // Application State
  const [dbState, setDbState] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"itinerary" | "guide" | "companions" | "budget" | "safety">("itinerary");
  const [loading, setLoading] = useState(false);

  // Form Inputs
  const [query, setQuery] = useState("");
  const [fromLoc, setFromLoc] = useState("Mysore");
  const [toLoc, setToLoc] = useState("Bangalore");
  const [budgetVal, setBudgetVal] = useState("1000");
  const [duration, setDuration] = useState("1");
  const [style, setStyle] = useState("Balanced");
  const [interests, setInterests] = useState<string[]>(["Food", "Photography", "Shopping"]);

  // Agent Pipeline Execution Stream Logs
  const [agentLogs, setAgentLogs] = useState<string[]>([]);
  const [isAgentExecuting, setIsAgentExecuting] = useState(false);

  // Individual loaders
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [savingsLoading, setSavingsLoading] = useState<string | null>(null);
  const [applyAlertLoading, setApplyAlertLoading] = useState<string | null>(null);

  // Load backend state on mount
  const fetchState = async () => {
    try {
      const res = await fetch("/api/state");
      const data = await res.json();
      setDbState(data);
    } catch (err) {
      console.error("Failed to load backend system state:", err);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  // Preset Template Pills
  const templates = [
    {
      label: "Mysore to Bangalore under ₹1000 (Photography & Food)",
      from: "Mysore",
      to: "Bangalore",
      budget: "1000",
      days: "1",
      interests: ["Food", "Photography", "Shopping"],
      style: "Balanced",
      query: "I have ₹1000. I want to travel from Mysore to Bangalore for 1 day. I like street food, local heritage, and photography.",
    },
    {
      label: "Coorg Eco-Trek under ₹3000 (Nature & Adventure)",
      from: "Bangalore",
      to: "Coorg",
      budget: "3000",
      days: "2",
      interests: ["Adventure", "Nature", "Sightseeing"],
      style: "Budget",
      query: "Eco-trekking weekend trip in Coorg for under ₹3000 with organic sightseeing, hiking, and waterfalls.",
    },
    {
      label: "Bangalore Tech Hub Tour under ₹1500 (Leisure & Shopping)",
      from: "Mysore",
      to: "Bangalore Tech Hub",
      budget: "1500",
      days: "1",
      interests: ["Shopping", "Technology", "Food"],
      style: "Luxury",
      query: "A high-tech exploration of Bangalore Commercial street, museum hub, and iconic tiffins under ₹1500.",
    },
  ];

  const applyTemplate = (t: typeof templates[0]) => {
    setFromLoc(t.from);
    setToLoc(t.to);
    setBudgetVal(t.budget);
    setDuration(t.days);
    setStyle(t.style);
    setInterests(t.interests);
    setQuery(t.query);
  };

  // Run the multi-agent AI pipeline
  const handleGenerateTrip = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setIsAgentExecuting(true);
    setAgentLogs([]);

    // Animate execution log milestones representing multi-agent orchestration
    const logs = [
      "🤖 [Travel Orchestrator Agent] Initiated. Reading natural request constraints...",
      `📍 Setting origin: "${fromLoc}", destination: "${toLoc}", budget constraint: ₹${budgetVal}.`,
      "🧠 [Planner Agent] Querying regional attractions, walking paths, and weather predictions...",
      "📉 [Budget Agent] Restricting premium cab fares, matching public transport train/bus timetables...",
      "🛡️ [Safety Agent] Mapping nearby police kiosks and hospital hotlines along transit corridor...",
      "🤝 [Companion Agent] Scanning verified saathi route matches for today...",
      "⚡ Compiling consolidated Travel OS state...",
    ];

    for (let i = 0; i < logs.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setAgentLogs((prev) => [...prev, logs[i]]);
    }

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLocation: fromLoc,
          destination: toLoc,
          budget: Number(budgetVal),
          durationDays: Number(duration),
          travelStyle: style,
          interests,
          foodPreference: "Local Street Food",
        }),
      });
      const data = await res.json();
      if (data.state) {
        setDbState(data.state);
        setAgentLogs((prev) => [...prev, "✓ [Success] New Travel Operating System State loaded successfully!"]);
      }
    } catch (err) {
      console.error(err);
      setAgentLogs((prev) => [...prev, "❌ Orchestrator failed due to network error. Loaded static failsafe itinerary."]);
    } finally {
      setLoading(false);
      setTimeout(() => setIsAgentExecuting(false), 2000);
    }
  };

  // Book transport / activity
  const handleBookItem = async (activity: any) => {
    setBookingLoading(activity.id);
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activity.type === "Hotel" ? "Hotel" : activity.type === "Sightseeing" ? "Activity" : "Transport",
          optionId: activity.id,
          cost: activity.cost,
          title: activity.activity,
          provider: activity.location,
        }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    } finally {
      setBookingLoading(null);
    }
  };

  // Apply budget alternative suggestion
  const handleApplySavings = async (suggestionText: string) => {
    setSavingsLoading(suggestionText);
    try {
      const res = await fetch("/api/budget/apply-savings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suggestionText }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingsLoading(null);
    }
  };

  // Apply weather guide alert re-routing
  const handleApplyAlert = async (alertId: string) => {
    setApplyAlertLoading(alertId);
    try {
      const res = await fetch("/api/guide/apply-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    } finally {
      setApplyAlertLoading(null);
    }
  };

  // Add manual transaction
  const handleAddManualExpense = async (title: string, amount: number, category: any) => {
    try {
      const res = await fetch("/api/expense/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, amount, category, paymentMethod: "UPI" }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle SOS Active status
  const handleToggleSOS = async (active: boolean) => {
    try {
      const res = await fetch("/api/safety/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Location Sharing Coordinates
  const handleToggleLocationShare = async (shareLocation: boolean) => {
    try {
      const res = await fetch("/api/safety/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareLocation }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger Match / Chat action for companion
  const handleMatchAction = async (companionId: string, action: "request" | "accept" | "reject") => {
    try {
      const res = await fetch("/api/companion/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companionId, action }),
      });
      const data = await res.json();
      if (data.state) setDbState(data.state);
    } catch (err) {
      console.error(err);
    }
  };

  // Send Chat message
  const handleSendMessage = async (companionId: string, text: string) => {
    try {
      const res = await fetch("/api/companion/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companionId, text }),
      });
      const data = await res.json();
      if (data.message) {
        // Immediate local push to avoid waiting for fetch
        setDbState((prev: any) => ({
          ...prev,
          messages: [...prev.messages, data.message],
        }));
      }
      // Re-trigger fetch in background to load automated bot reply later
      setTimeout(fetchState, 1600);
    } catch (err) {
      console.error(err);
    }
  };

  // Reset System State to seed parameters
  const handleReset = async () => {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (data.state) {
        setDbState(data.state);
        alert("Trip environment successfully reset to Mysore-Bangalore seed.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeTrip = dbState?.activeTrip;
  const bookings = dbState?.bookings || [];
  const expenses = dbState?.expenses || [];
  const companions = dbState?.companions || [];
  const matches = dbState?.matches || [];
  const messages = dbState?.messages || [];
  const safety = dbState?.safety || { isSOSActive: false, liveLocationShared: false, contacts: [], nearestSafeZone: "" };
  const alerts = dbState?.alerts || [];
  const userProfile = dbState?.userProfile || { name: "Guest Traveler", email: "", isPremium: false, verificationStatus: "" };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* SaaS Main Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-sm backdrop-blur-md bg-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-900 rounded-2xl flex items-center justify-center shadow-md">
              <Compass className="w-5.5 h-5.5 text-emerald-400 animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 tracking-tight">
                Travel Saathi <span className="text-emerald-500">AI</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">Travel Operating System</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleReset}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Seed
            </button>

            {/* Profile Avatar widget */}
            <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
              <div className="text-right hidden sm:block">
                <div className="flex items-center gap-1.5 justify-end">
                  <h4 className="text-xs font-bold text-slate-800">{userProfile.name}</h4>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[9px] font-mono text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.2 rounded-md font-bold mt-1 inline-block">
                  {userProfile.verificationStatus}
                </span>
              </div>
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120"
                alt="Profile Avatar"
                className="w-10 h-10 rounded-full border-2 border-white shadow object-cover"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main SaaS Platform Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Natural Language Planning Terminal */}
        <section className="bg-white border border-slate-150 rounded-3xl p-6.5 shadow-sm">
          <div className="flex items-center gap-2 mb-4.5">
            <Sparkles className="w-5 h-5 text-emerald-500 fill-emerald-100 animate-pulse" />
            <h2 className="text-lg font-black text-slate-900 tracking-tight">AI Travel Orchestrator Terminal</h2>
          </div>

          <form onSubmit={handleGenerateTrip} className="flex flex-col gap-4.5">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe your destination, budget caps, styles, interests (e.g., I have ₹1000 from Mysore to Bangalore, food, photo)..."
                className="w-full pl-5 pr-32 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-800 placeholder-slate-400 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white transition-all shadow-inner"
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2.5 top-2.5 px-6 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow flex items-center gap-1.5"
              >
                {loading ? (
                  <>
                    <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Compass className="w-4 h-4 text-emerald-400" />
                    Plan Trip
                  </>
                )}
              </button>
            </div>

            {/* Quick Template pills selection */}
            <div>
              <span className="text-[10px] uppercase font-mono text-slate-400 tracking-widest block mb-2.5">
                Quick Template Launchers
              </span>
              <div className="flex flex-wrap gap-2">
                {templates.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyTemplate(t)}
                    className="text-[11px] font-semibold bg-slate-50 border border-slate-200 hover:border-slate-350 text-slate-600 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Structured Advanced Fields */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1.5">Origin</label>
                <input
                  type="text"
                  value={fromLoc}
                  onChange={(e) => setFromLoc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1.5">Destination</label>
                <input
                  type="text"
                  value={toLoc}
                  onChange={(e) => setToLoc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1.5">Budget Cap (₹)</label>
                <input
                  type="number"
                  value={budgetVal}
                  onChange={(e) => setBudgetVal(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1.5">Travel Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold focus:outline-none"
                >
                  <option value="Balanced">Balanced</option>
                  <option value="Budget">Budget Eco</option>
                  <option value="Luxury">Premium Luxury</option>
                  <option value="Adventure">Adventure</option>
                </select>
              </div>
            </div>
          </form>
        </section>

        {/* Live Multi-Agent Execution stream overlay logs */}
        {isAgentExecuting && (
          <div className="bg-slate-950 border border-slate-850 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-widest font-mono">
                Agentic Pipeline Execution Log
              </h4>
            </div>
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-4 font-mono text-[11px] text-slate-300 flex flex-col gap-2 max-h-[180px] overflow-y-auto">
              {agentLogs.map((log, idx) => (
                <div key={idx} className="flex items-start gap-2 animate-fade-in">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{log}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SaaS Workspace Interface Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Tactical Left column (Map, Alerts, or Quick Guides depending on Tab) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <MapVisualizer
              currentLocation={activeTrip?.currentLocation || fromLoc}
              destination={activeTrip?.destination || toLoc}
              dayByDay={activeTrip?.dayByDay}
              safetyContacts={safety.contacts}
              companions={companions}
              sosActive={safety.isSOSActive}
            />

            {/* Travel Wallet Summary Cards */}
            <div className="bg-white border border-slate-150 rounded-3xl p-5 shadow-sm flex flex-col gap-4">
              <h4 className="text-sm font-extrabold text-slate-900">Workspace Fast Facts</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <span className="text-[9px] text-slate-400 font-mono block">Confirmed Tickets</span>
                  <span className="text-sm font-bold text-slate-800 mt-1 block">
                    {bookings.length} Bookings
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <span className="text-[9px] text-slate-400 font-mono block">Spent Ledger</span>
                  <span className="text-sm font-bold text-slate-800 mt-1 block">
                    ₹{expenses.reduce((sum: number, item: any) => sum + item.amount, 0)} INR
                  </span>
                </div>
              </div>

              {alerts.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-2.5">
                  <span className="w-2.5 h-2.5 bg-amber-400 rounded-full shrink-0 mt-1.5 animate-pulse" />
                  <p className="text-[11px] text-amber-800 font-medium">
                    {alerts.filter((a: any) => !a.isApplied)[0]?.message || "All alerts applied and optimized."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Core Workspace Hub (Tabs & Multi-View Module Canvas) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Airbnb Inspired Main Navigation Tabs */}
            <div className="bg-white border border-slate-150 p-1.5 rounded-2xl flex flex-wrap gap-1 shadow-sm">
              <button
                onClick={() => setActiveTab("itinerary")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === "itinerary" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Layers className="w-4 h-4" /> Itinerary & Map
              </button>
              <button
                onClick={() => setActiveTab("guide")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === "guide" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Navigation className="w-4 h-4 text-emerald-400" /> GPS & Guide
              </button>
              <button
                onClick={() => setActiveTab("companions")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === "companions" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Users className="w-4 h-4 text-sky-400" /> Companion Finder
              </button>
              <button
                onClick={() => setActiveTab("budget")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === "budget" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Wallet className="w-4 h-4 text-emerald-400" /> Budget Optimizer
              </button>
              <button
                onClick={() => setActiveTab("safety")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === "safety" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-red-400" /> SOS & Safety
              </button>
            </div>

            {/* Dynamic View Canvas */}
            <div className="transition-all duration-350">
              {activeTab === "itinerary" && (
                <ItineraryTimeline
                  dayByDay={activeTrip?.dayByDay}
                  onBookItem={handleBookItem}
                  bookingLoading={bookingLoading}
                />
              )}

              {activeTab === "guide" && (
                <LiveTripGuide
                  alerts={alerts}
                  currentStop={activeTrip?.dayByDay?.[0]?.activities?.[0]?.location || "Mysore Junction"}
                  nextStop={activeTrip?.dayByDay?.[0]?.activities?.[1]?.location || "Lalbagh, Bangalore"}
                  onApplyAlert={handleApplyAlert}
                  applyAlertLoading={applyAlertLoading}
                />
              )}

              {activeTab === "companions" && (
                <CompanionFinder
                  companions={companions}
                  matches={matches}
                  messages={messages}
                  onMatchAction={handleMatchAction}
                  onSendMessage={handleSendMessage}
                />
              )}

              {activeTab === "budget" && (
                <BudgetDashboard
                  totalBudget={activeTrip?.totalBudget || Number(budgetVal)}
                  estimatedCost={activeTrip?.estimatedTotalCost || 0}
                  remainingBudget={activeTrip?.remainingBudget || 0}
                  expenses={expenses}
                  suggestions={activeTrip?.budgetOptimization?.suggestions}
                  onApplySavings={handleApplySavings}
                  savingsLoading={savingsLoading}
                  onAddManualExpense={handleAddManualExpense}
                />
              )}

              {activeTab === "safety" && (
                <SafetySOSPanel
                  isSOSActive={safety.isSOSActive}
                  liveLocationShared={safety.liveLocationShared}
                  contacts={safety.contacts}
                  nearestSafeZone={safety.nearestSafeZone}
                  onToggleSOS={handleToggleSOS}
                  onToggleLocationShare={handleToggleLocationShare}
                />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
