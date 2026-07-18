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
  ChevronLeft,
  User,
  Check,
  AlertCircle,
  X,
  Sliders,
  Eye,
  BookOpen,
  ArrowRight,
  Heart,
  Camera,
  Utensils,
  Map,
  Plane,
  Building,
  Car,
  ShoppingBag,
  Ticket,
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

  // Multi-step Travel Wizard States
  const [planningMode, setPlanningMode] = useState<"visitor" | "traveler" | null>(null);
  const [wizardStep, setWizardStep] = useState(1);

  // Visitor Wizard State Fields
  const [visCity, setVisCity] = useState("Bangalore");
  const [visDays, setVisDays] = useState("2 Days");
  const [visCustomDays, setVisCustomDays] = useState("4");
  const [visBudget, setVisBudget] = useState("5000");
  const [visPeople, setVisPeople] = useState("2 People");
  const [visStyle, setVisStyle] = useState("Balanced");
  const [visInterests, setVisInterests] = useState<string[]>(["Nature", "Food", "Photography"]);
  const [visFoodPref, setVisFoodPref] = useState("No Preference");
  const [visHotelPref, setVisHotelPref] = useState("3 Star");
  const [visTransPref, setVisTransPref] = useState("No Preference");

  // Traveler Wizard State Fields
  const [travOrigin, setTravOrigin] = useState("Mysore");
  const [travDest, setTravDest] = useState("Bangalore");
  const [travDate, setTravDate] = useState("2026-07-19");
  const [travReturnDate, setTravReturnDate] = useState("2026-07-21");
  const [travBudget, setTravBudget] = useState("5000");
  const [travPeople, setTravPeople] = useState("2 People");
  const [travStyle, setTravStyle] = useState("Balanced");
  const [travTransPref, setTravTransPref] = useState("No Preference");
  const [travNeedHotel, setTravNeedHotel] = useState("Yes");
  const [travInterests, setTravInterests] = useState<string[]>(["Food", "Nature", "Shopping", "Photography"]);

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

  // Run the multi-step Travel Wizard Optimization pipeline
  const handleWizardSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setIsAgentExecuting(true);
    setAgentLogs([]);

    const isVisitor = planningMode === "visitor";
    
    // Extrapolate values
    const finalDest = isVisitor ? visCity : travDest;
    const finalOrigin = isVisitor ? visCity : travOrigin; // visitor starts in same city
    
    // Calculate days
    let finalDays = 1;
    if (isVisitor) {
      if (visDays === "Custom") {
        finalDays = Number(visCustomDays) || 2;
      } else if (visDays === "1 Week") {
        finalDays = 7;
      } else {
        finalDays = Number(visDays.replace(" Day", "").replace(" Days", "")) || 2;
      }
    } else {
      // Calculate from travDate & travReturnDate
      if (travReturnDate && travDate) {
        const start = new Date(travDate);
        const end = new Date(travReturnDate);
        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          const diff = end.getTime() - start.getTime();
          finalDays = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);
        } else {
          finalDays = 2;
        }
      } else {
        finalDays = 2; // Default if no return date
      }
    }

    const finalBudget = isVisitor ? Number(visBudget) : Number(travBudget);
    
    let travelersCountVal = 1;
    const peopleStr = isVisitor ? visPeople : travPeople;
    if (peopleStr === "Solo") travelersCountVal = 1;
    else if (peopleStr === "2 People") travelersCountVal = 2;
    else if (peopleStr === "Family") travelersCountVal = 4;
    else if (peopleStr === "Friends") travelersCountVal = 4;
    else if (peopleStr === "Group") travelersCountVal = 6;

    const finalStyle = isVisitor ? visStyle : travStyle;
    const finalInterests = isVisitor ? visInterests : travInterests;
    const finalFood = isVisitor ? visFoodPref : "No Preference";
    const finalTrans = isVisitor ? [visTransPref] : [travTransPref];
    const finalHotel = isVisitor ? visHotelPref : (travNeedHotel === "Yes" ? "3 Star" : "No Hotel Needed");

    const logs = [
      `🤖 [Travel Saathi AI] Launching multi-agent optimization for ${planningMode?.toUpperCase()} profile...`,
      `📍 Target Destination: "${finalDest}" (Staying for ${finalDays} Days).`,
      `💰 Total Budget Allocation: ₹${finalBudget} (INR) for ${travelersCountVal} traveler(s).`,
      `🏨 Accommodations: ${finalHotel}. Food Preferences: ${finalFood}.`,
      `🗺️ Style: "${finalStyle}". Interests: [${finalInterests.join(", ")}].`,
      "🧠 [Planner Agent] Querying regional attractions, tourist places, hidden gems, and restaurants...",
      "📉 [Budget Agent] Fitting entries into optimized Knapsack matrix...",
      "🛡️ [Safety Agent] Anchoring secure police zones, hospital networks, and helpline coordinates...",
      "⚡ Programmatically building 5 distinct optimized routes (Plans A to E)...",
    ];

    for (let i = 0; i < logs.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setAgentLogs((prev) => [...prev, logs[i]]);
    }

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLocation: finalOrigin,
          destination: finalDest,
          budget: finalBudget,
          durationDays: finalDays,
          travelersCount: travelersCountVal,
          travelStyle: finalStyle,
          interests: finalInterests,
          foodPreference: finalFood,
          transportPreference: finalTrans,
          hotelPreference: finalHotel
        }),
      });
      const data = await res.json();
      if (data.state) {
        setDbState(data.state);
        setAgentLogs((prev) => [...prev, "✓ [Success] Five custom optimized profiles loaded successfully!"]);
        // Jump tab to itinerary
        setActiveTab("itinerary");
      }
    } catch (err) {
      console.error(err);
      setAgentLogs((prev) => [...prev, "❌ Failed to generate plans. Serving failsafe plans."]);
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

  // Select and activate optimized plan type
  const handleSelectPlan = async (planType: string) => {
    try {
      const res = await fetch("/api/plan/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planType }),
      });
      const data = await res.json();
      if (data.state) {
        setDbState(data.state);
      }
    } catch (err) {
      console.error("Failed to activate selected plan profile:", err);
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
        {/* Intelligent Step-by-Step Travel Wizard */}
        <section className="bg-white border border-slate-150 rounded-3xl p-6 sm:p-8 shadow-sm transition-all duration-300 relative overflow-hidden">
          {/* Decorative Background Blob */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-50 rounded-full blur-3xl pointer-events-none" />

          {planningMode === null ? (
            <div className="text-center py-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full text-xs font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                AI-Powered Travel OS
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">
                What are you planning today?
              </h2>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mb-8">
                Select your travel style below to launch the multi-agent optimization matrix.
              </p>

              {/* Mode Selection Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                {/* Visitor Card */}
                <div
                  onClick={() => {
                    setPlanningMode("visitor");
                    setWizardStep(1);
                  }}
                  className="group relative bg-slate-50 border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/10 rounded-2xl p-6 text-left cursor-pointer transition-all duration-300 transform hover:-translate-y-1 shadow-sm"
                >
                  <div className="w-12 h-12 bg-white border border-slate-200 group-hover:border-emerald-300 group-hover:bg-emerald-50 rounded-xl flex items-center justify-center text-xl shadow-sm mb-4 transition-all">
                    🚶
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight group-hover:text-emerald-700 transition-all flex items-center gap-2">
                    Visitor
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    I am already in a city or will reach a city and I want to explore it.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                    {["Bangalore", "Mysore", "Delhi", "Goa"].map((c) => (
                      <span key={c} className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2.5 py-1 rounded-lg">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Traveler Card */}
                <div
                  onClick={() => {
                    setPlanningMode("traveler");
                    setWizardStep(1);
                  }}
                  className="group relative bg-slate-50 border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/10 rounded-2xl p-6 text-left cursor-pointer transition-all duration-300 transform hover:-translate-y-1 shadow-sm"
                >
                  <div className="w-12 h-12 bg-white border border-slate-200 group-hover:border-emerald-300 group-hover:bg-emerald-50 rounded-xl flex items-center justify-center text-xl shadow-sm mb-4 transition-all">
                    🧳
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight group-hover:text-emerald-700 transition-all flex items-center gap-2">
                    Traveler
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    I want to travel from one place to another and need a complete trip plan.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                    {["Intercity", "Hotel Options", "Transit route", "Multi-Day"].map((f) => (
                      <span key={f} className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2.5 py-1 rounded-lg">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {/* Active Wizard Form */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg font-mono uppercase">
                      {planningMode} Profile
                    </span>
                    <button
                      onClick={() => setPlanningMode(null)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-900 transition-all"
                    >
                      (Change Mode)
                    </button>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                    {planningMode === "visitor" ? "Explore local sights and hidden gems" : "Setup inter-city travel itinerary"}
                  </h3>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold font-mono text-slate-500">
                    Step {wizardStep} of {planningMode === "visitor" ? 9 : 10}
                  </span>
                  {/* Progress Block Bars */}
                  <div className="flex gap-1 mt-1.5">
                    {Array.from({ length: planningMode === "visitor" ? 9 : 10 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-2 w-5 rounded-md transition-all duration-300 ${
                          i < wizardStep ? "bg-emerald-500 shadow-sm" : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Steps Canvas */}
              <form onSubmit={handleWizardSubmit} className="min-h-[220px]">
                {/* VISITOR STEPS */}
                {planningMode === "visitor" && (
                  <div>
                    {/* Step 1: Destination City */}
                    {wizardStep === 1 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Which city are you visiting?
                        </label>
                        <p className="text-xs text-slate-500">Select or enter the target city to search sightseeing and optimized loops.</p>
                        <input
                          type="text"
                          value={visCity}
                          onChange={(e) => setVisCity(e.target.value)}
                          placeholder="e.g. Bangalore, Mysore, Goa..."
                          className="w-full max-w-md px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-1 focus:ring-slate-900 focus:bg-white focus:outline-none transition-all"
                        />
                        <div className="flex flex-wrap gap-2 pt-2">
                          {["Bangalore", "Mysore", "Goa", "Delhi"].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setVisCity(c)}
                              className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                                visCity === c
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-350"
                              }`}
                            >
                              📍 {c}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 2: Duration staying */}
                    {wizardStep === 2 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          How many days are you staying?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {["1 Day", "2 Days", "3 Days", "1 Week", "Custom"].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setVisDays(d)}
                              className={`p-3.5 rounded-xl border text-xs font-bold transition-all text-center ${
                                visDays === d
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                        {visDays === "Custom" && (
                          <div className="pt-2 max-w-xs">
                            <label className="text-[10px] font-bold text-slate-400 block mb-1">Enter number of days:</label>
                            <input
                              type="number"
                              min="1"
                              max="30"
                              value={visCustomDays}
                              onChange={(e) => setVisCustomDays(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Step 3: Total Budget */}
                    {wizardStep === 3 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          What is your total budget?
                        </label>
                        <p className="text-xs text-slate-500">Slide to select budget cap or tap quick selection buttons.</p>
                        
                        <div className="pt-3 max-w-md">
                          <div className="flex justify-between text-xs font-mono font-bold mb-2">
                            <span className="text-slate-400">Min: ₹1,000</span>
                            <span className="text-emerald-600 text-sm bg-emerald-50 px-2.5 py-1 rounded-md">Selected: ₹{visBudget} INR</span>
                            <span className="text-slate-400">Max: ₹50,000</span>
                          </div>
                          <input
                            type="range"
                            min="1000"
                            max="50000"
                            step="500"
                            value={visBudget}
                            onChange={(e) => setVisBudget(e.target.value)}
                            className="w-full accent-emerald-500 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          {["3000", "5000", "10000", "25000"].map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setVisBudget(b)}
                              className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border transition-all ${
                                visBudget === b
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              ₹{Number(b).toLocaleString()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 4: Travelers count */}
                    {wizardStep === 4 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          How many people are traveling?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {["Solo", "2 People", "Family", "Friends", "Group"].map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setVisPeople(p)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center gap-2 ${
                                visPeople === p
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-350"
                              }`}
                            >
                              <span className="text-base">
                                {p === "Solo" ? "👤" : p === "2 People" ? "👥" : p === "Family" ? "🏡" : p === "Friends" ? "🍻" : "🎒"}
                              </span>
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 5: Travel Style */}
                    {wizardStep === 5 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          What is your Travel Style?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {["Budget", "Balanced", "Luxury", "Backpacking", "Family", "Business", "Adventure"].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setVisStyle(s)}
                              className={`p-3.5 rounded-xl border text-xs font-bold transition-all text-center ${
                                visStyle === s
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 6: Interests */}
                    {wizardStep === 6 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex justify-between items-center">
                          <label className="block text-sm font-black text-slate-800">
                            Select Interests (Allow multiple selections)
                          </label>
                          <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                            {visInterests.length} Selected
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {[
                            { name: "Nature", icon: "🌲" },
                            { name: "Photography", icon: "📸" },
                            { name: "Shopping", icon: "🛍️" },
                            { name: "Food", icon: "🍲" },
                            { name: "Historical Places", icon: "🏛️" },
                            { name: "Temples", icon: "🛕" },
                            { name: "Nightlife", icon: "🌙" },
                            { name: "Museums", icon: "🖼️" },
                            { name: "Architecture", icon: "🏛️" },
                            { name: "Adventure", icon: "🧗" },
                            { name: "Wildlife", icon: "🦁" },
                            { name: "Waterfalls", icon: "🌊" },
                            { name: "Technology", icon: "💻" },
                            { name: "Entertainment", icon: "🎭" }
                          ].map((item) => {
                            const isSelected = visInterests.includes(item.name);
                            return (
                              <button
                                key={item.name}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setVisInterests(visInterests.filter((i) => i !== item.name));
                                  } else {
                                    setVisInterests([...visInterests, item.name]);
                                  }
                                }}
                                className={`text-xs font-semibold px-3.5 py-2 rounded-xl border transition-all flex items-center gap-1.5 ${
                                  isSelected
                                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                                }`}
                              >
                                <span>{item.icon}</span>
                                {item.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Step 7: Food Preference */}
                    {wizardStep === 7 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Food Preference
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {["Vegetarian", "Non Vegetarian", "Vegan", "No Preference", "Local Food", "Street Food", "Fine Dining"].map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setVisFoodPref(f)}
                              className={`p-3.5 rounded-xl border text-xs font-bold transition-all text-center ${
                                visFoodPref === f
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              🍲 {f}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 8: Hotel Preference */}
                    {wizardStep === 8 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Hotel Preference
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {["No Hotel Needed", "Budget Hotel", "3 Star", "4 Star", "5 Star", "Hostel", "Homestay", "Apartment"].map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => setVisHotelPref(h)}
                              className={`p-3.5 rounded-xl border text-xs font-bold transition-all text-center ${
                                visHotelPref === h
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              🏨 {h}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 9: Transportation Preference */}
                    {wizardStep === 9 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Transportation Preference
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-medium">
                          {["Walking", "Metro", "Bus", "Cab", "Bike Rental", "Auto", "No Preference"].map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setVisTransPref(t)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center gap-1.5 ${
                                visTransPref === t
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <span className="text-base">
                                {t === "Walking" ? "🚶" : t === "Metro" ? "🚇" : t === "Bus" ? "🚌" : t === "Cab" ? "🚕" : t === "Bike Rental" ? "🏍️" : t === "Auto" ? "🛺" : "🌍"}
                              </span>
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TRAVELER STEPS */}
                {planningMode === "traveler" && (
                  <div>
                    {/* Step 1: Origin */}
                    {wizardStep === 1 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Starting Point (Origin)
                        </label>
                        <p className="text-xs text-slate-500">Where are you traveling from?</p>
                        <input
                          type="text"
                          value={travOrigin}
                          onChange={(e) => setTravOrigin(e.target.value)}
                          placeholder="e.g. Mysore, Bangalore, Chennai..."
                          className="w-full max-w-md px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-1 focus:ring-slate-900 focus:bg-white focus:outline-none transition-all"
                        />
                        <div className="flex flex-wrap gap-2 pt-2">
                          {["Mysore", "Bangalore", "Chennai", "Mumbai", "Hyderabad"].map((o) => (
                            <button
                              key={o}
                              type="button"
                              onClick={() => setTravOrigin(o)}
                              className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                                travOrigin === o
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-350"
                              }`}
                            >
                              🏡 {o}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 2: Destination */}
                    {wizardStep === 2 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Target Destination City
                        </label>
                        <p className="text-xs text-slate-500">Which city do you want to reach?</p>
                        <input
                          type="text"
                          value={travDest}
                          onChange={(e) => setTravDest(e.target.value)}
                          placeholder="e.g. Bangalore, Coorg, Ooty..."
                          className="w-full max-w-md px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-1 focus:ring-slate-900 focus:bg-white focus:outline-none transition-all"
                        />
                        <div className="flex flex-wrap gap-2 pt-2">
                          {["Bangalore", "Coorg", "Mysore", "Ooty", "Goa"].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setTravDest(d)}
                              className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                                travDest === d
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-350"
                              }`}
                            >
                              🎯 {d}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 3: Travel Date */}
                    {wizardStep === 3 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          When do you wish to start your journey?
                        </label>
                        <p className="text-xs text-slate-500 font-medium">Select departure date</p>
                        <input
                          type="date"
                          value={travDate}
                          onChange={(e) => setTravDate(e.target.value)}
                          className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Step 4: Return Date */}
                    {wizardStep === 4 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          When do you wish to return? (Optional)
                        </label>
                        <p className="text-xs text-slate-500 font-medium">Leave empty for a single or open return day</p>
                        <div className="flex items-center gap-3">
                          <input
                            type="date"
                            value={travReturnDate}
                            onChange={(e) => setTravReturnDate(e.target.value)}
                            className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                          />
                          {travReturnDate && (
                            <button
                              type="button"
                              onClick={() => setTravReturnDate("")}
                              className="text-xs font-bold text-red-500 hover:underline"
                            >
                              Clear Return Date
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 5: Budget */}
                    {wizardStep === 5 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Allocated Trip Budget (INR)
                        </label>
                        <div className="pt-3 max-w-md">
                          <div className="flex justify-between text-xs font-mono font-bold mb-2">
                            <span className="text-slate-400">Min: ₹2,000</span>
                            <span className="text-emerald-600 text-sm bg-emerald-50 px-2.5 py-1 rounded-md font-mono">Selected: ₹{travBudget} INR</span>
                            <span className="text-slate-400">Max: ₹1,00000</span>
                          </div>
                          <input
                            type="range"
                            min="2000"
                            max="100000"
                            step="1000"
                            value={travBudget}
                            onChange={(e) => setTravBudget(e.target.value)}
                            className="w-full accent-emerald-500 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          {["3000", "5000", "10000", "25000"].map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setTravBudget(b)}
                              className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border transition-all ${
                                travBudget === b
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              ₹{Number(b).toLocaleString()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 6: Number of travelers */}
                    {wizardStep === 6 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Total travelers count
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {["Solo", "2 People", "Family", "Friends", "Group"].map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setTravPeople(p)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center gap-2 ${
                                travPeople === p
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-350"
                              }`}
                            >
                              <span className="text-base">
                                {p === "Solo" ? "👤" : p === "2 People" ? "👥" : p === "Family" ? "🏡" : p === "Friends" ? "🍻" : "🎒"}
                              </span>
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 7: Travel Style */}
                    {wizardStep === 7 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Travel Style Category
                        </label>
                        <div className="grid grid-cols-3 gap-3 max-w-md">
                          {["Budget", "Balanced", "Luxury"].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setTravStyle(s)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center ${
                                travStyle === s
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {s === "Budget" ? "📉 Budget" : s === "Balanced" ? "⚖️ Balanced" : "💎 Luxury"}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 8: Preferred transportation */}
                    {wizardStep === 8 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Preferred Transportation Mode
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                          {["Bus", "Train", "Flight", "Own Vehicle", "Bike", "Cab", "No Preference"].map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setTravTransPref(t)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center justify-center gap-1.5 ${
                                travTransPref === t
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <span className="text-base">
                                {t === "Bus" ? "🚌" : t === "Train" ? "🚆" : t === "Flight" ? "✈️" : t === "Own Vehicle" ? "🚗" : t === "Bike" ? "🏍️" : t === "Cab" ? "🚕" : "🌍"}
                              </span>
                              <span className="leading-tight">{t}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 9: Need Hotel */}
                    {wizardStep === 9 && (
                      <div className="space-y-4 animate-fade-in">
                        <label className="block text-sm font-black text-slate-800">
                          Do you need a hotel recommendation?
                        </label>
                        <div className="grid grid-cols-2 gap-3 max-w-xs">
                          {["Yes", "No"].map((choice) => (
                            <button
                              key={choice}
                              type="button"
                              onClick={() => setTravNeedHotel(choice)}
                              className={`p-4 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center gap-1.5 ${
                                travNeedHotel === choice
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <span>{choice === "Yes" ? "🏨" : "❌"}</span>
                              {choice === "Yes" ? "Yes, include hotels" : "No hotel needed"}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 10: Interests */}
                    {wizardStep === 10 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex justify-between items-center">
                          <label className="block text-sm font-black text-slate-800">
                            Select Interests
                          </label>
                          <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                            {travInterests.length} Selected
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {[
                            { name: "Food", icon: "🍲" },
                            { name: "Nature", icon: "🌲" },
                            { name: "Shopping", icon: "🛍️" },
                            { name: "Photography", icon: "📸" },
                            { name: "Temples", icon: "🛕" },
                            { name: "Adventure", icon: "🧗" },
                            { name: "Museums", icon: "🖼️" },
                            { name: "Entertainment", icon: "🎭" },
                            { name: "Technology", icon: "💻" },
                            { name: "Nightlife", icon: "🌙" }
                          ].map((item) => {
                            const isSelected = travInterests.includes(item.name);
                            return (
                              <button
                                key={item.name}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setTravInterests(travInterests.filter((i) => i !== item.name));
                                  } else {
                                    setTravInterests([...travInterests, item.name]);
                                  }
                                }}
                                className={`text-xs font-semibold px-3.5 py-2 rounded-xl border transition-all flex items-center gap-1.5 ${
                                  isSelected
                                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                                }`}
                              >
                                <span>{item.icon}</span>
                                {item.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Navigation Buttons */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPlanningMode(null)}
                      className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-500 rounded-xl transition-all cursor-pointer"
                    >
                      Reset Selection
                    </button>
                    {wizardStep > 1 && (
                      <button
                        type="button"
                        onClick={() => setWizardStep((prev) => prev - 1)}
                        className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Back
                      </button>
                    )}
                  </div>

                  <div>
                    {wizardStep < (planningMode === "visitor" ? 9 : 10) ? (
                      <button
                        type="button"
                        onClick={() => setWizardStep((prev) => prev + 1)}
                        className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        Continue <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:from-slate-200 disabled:to-slate-300 text-white text-xs font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-lg transform active:scale-95"
                      >
                        {loading ? (
                          <>
                            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Optimizing across 5 profiles...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-white fill-white/20" />
                            Generate 5 Optimized Plans
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          )}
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
                <div className="flex flex-col gap-6">
                  {/* Multi-Plan Optimization Matrix Panel */}
                  {dbState?.availablePlans && dbState.availablePlans.length > 0 && (
                    <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                        <div>
                          <div className="flex items-center gap-2">
                            <Layers className="w-5 h-5 text-emerald-500" />
                            <h3 className="text-lg font-black text-slate-900 tracking-tight">
                              AI Multi-Plan Optimization Matrix
                            </h3>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Programmatically generated and optimized across 5 distinct travel profiles
                          </p>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100 px-3.5 py-1 rounded-xl">
                          <span className="text-[10px] font-mono font-bold text-emerald-800">
                            5 plans generated successfully
                          </span>
                        </div>
                      </div>

                      {/* 5 Plans Comparison Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {dbState.availablePlans.map((plan: any) => {
                          const isActive = plan.planType === activeTrip?.planType;
                          return (
                            <div
                              key={plan.planType}
                              onClick={() => handleSelectPlan(plan.planType)}
                              className={`border rounded-2xl p-4 flex flex-col justify-between transition-all cursor-pointer relative overflow-hidden h-52 group ${
                                isActive
                                  ? "bg-slate-950 border-slate-950 text-white shadow-lg"
                                  : "bg-slate-50 border-slate-200 hover:border-slate-350 hover:bg-white text-slate-800"
                              }`}
                            >
                              {/* Background Pattern */}
                              <div className="absolute right-0 bottom-0 opacity-10 font-mono text-8xl font-black select-none pointer-events-none group-hover:scale-110 transition-transform">
                                {plan.planType}
                              </div>

                              <div>
                                <div className="flex justify-between items-start gap-1">
                                  <span
                                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                      isActive ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700"
                                    }`}
                                  >
                                    PLAN {plan.planType}
                                  </span>
                                  <span
                                    className={`text-xs font-bold font-mono ${
                                      isActive ? "text-emerald-400" : "text-emerald-600"
                                    }`}
                                  >
                                    ★ {plan.overallScore}
                                  </span>
                                </div>

                                <h4 className="text-sm font-bold tracking-tight mt-3 line-clamp-1">
                                  {plan.planName}
                                </h4>
                                <p className={`text-[10px] mt-1 font-semibold ${isActive ? "text-slate-300" : "text-slate-500"}`}>
                                  {plan.recommendedTransport}
                                </p>
                              </div>

                              <div className="mt-4 pt-3 border-t border-dashed border-slate-200/20">
                                <div className="flex justify-between items-center text-[11px]">
                                  <span className={isActive ? "text-slate-400" : "text-slate-500"}>Est. Cost:</span>
                                  <span className="font-extrabold font-mono">₹{plan.estimatedTotalCost}</span>
                                </div>
                                <div className="flex justify-between items-center text-[10px] mt-1">
                                  <span className={isActive ? "text-slate-400" : "text-slate-500"}>Walk/Day:</span>
                                  <span className="font-bold font-mono">{plan.walkingDistanceKm} km</span>
                                </div>

                                <button
                                  type="button"
                                  className={`w-full py-1.5 rounded-xl text-[10px] font-bold mt-3 transition-all ${
                                    isActive
                                      ? "bg-emerald-400 text-slate-950"
                                      : "bg-slate-900 text-white hover:bg-slate-850"
                                  }`}
                                >
                                  {isActive ? "Active Now" : "Activate"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Detailed Attributes Matrix Comparison Table */}
                      <div className="mt-6 border border-slate-150 rounded-2xl overflow-hidden bg-slate-50">
                        <div className="bg-slate-100 px-4.5 py-3 border-b border-slate-200 flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-800">
                            Comparison Metrics across profiles
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono font-bold">
                            Optimized for ₹{activeTrip?.totalBudget} Budget
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-[10px] text-slate-500 uppercase font-mono bg-slate-100/50">
                                <th className="px-4 py-2.5">Attribute</th>
                                {dbState.availablePlans.map((p: any) => (
                                  <th
                                    key={p.planType}
                                    className={`px-4 py-2.5 ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/40 font-black text-slate-800" : ""
                                    }`}
                                  >
                                    PLAN {p.planType}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b border-slate-150">
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Itinerary Profile</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 font-medium ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 font-bold" : "text-slate-600"
                                    }`}
                                  >
                                    {p.planName}
                                  </td>
                                ))}
                              </tr>
                              <tr className="border-b border-slate-150">
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Overall Score</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 font-bold font-mono text-emerald-600 ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 text-emerald-700" : ""
                                    }`}
                                  >
                                    ★ {p.overallScore} / 100
                                  </td>
                                ))}
                              </tr>
                              <tr className="border-b border-slate-150">
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Estimated Total Cost</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 font-bold font-mono ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 text-emerald-850" : "text-slate-800"
                                    }`}
                                  >
                                    ₹{p.estimatedTotalCost}
                                  </td>
                                ))}
                              </tr>
                              <tr className="border-b border-slate-150">
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Primary Transport</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 font-medium ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 font-bold text-slate-900" : "text-slate-600"
                                    }`}
                                  >
                                    {p.recommendedTransport}
                                  </td>
                                ))}
                              </tr>
                              <tr className="border-b border-slate-150">
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Pros</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 text-[11px] ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 font-semibold text-slate-900" : "text-slate-500"
                                    }`}
                                  >
                                    <ul className="list-disc pl-3 flex flex-col gap-0.5">
                                      {p.pros?.slice(0, 2).map((pro: string, i: number) => (
                                        <li key={i}>{pro}</li>
                                      ))}
                                    </ul>
                                  </td>
                                ))}
                              </tr>
                              <tr>
                                <td className="px-4 py-2.5 font-bold text-slate-700 bg-slate-100/20">Cons</td>
                                {dbState.availablePlans.map((p: any) => (
                                  <td
                                    key={p.planType}
                                    className={`px-4 py-2.5 text-[11px] ${
                                      p.planType === activeTrip?.planType ? "bg-emerald-50/20 text-slate-700" : "text-slate-500"
                                    }`}
                                  >
                                    <ul className="list-disc pl-3 text-[11px] text-slate-500 flex flex-col gap-0.5">
                                      {p.cons?.slice(0, 1).map((con: string, i: number) => (
                                        <li key={i}>{con}</li>
                                      ))}
                                    </ul>
                                  </td>
                                ))}
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  <ItineraryTimeline
                    dayByDay={activeTrip?.dayByDay}
                    onBookItem={handleBookItem}
                    bookingLoading={bookingLoading}
                  />
                </div>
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
