import { Link } from "react-router-dom";
import {
  Compass,
  MapPin,
  ShieldCheck,
  Wallet,
  ArrowRight,
  Clock,
  Utensils,
  Car,
  Users,
  CheckCircle2,
} from "lucide-react";

const SAMPLE_DAY = [
  { time: "08:00 AM", label: "Breakfast at MTR Lalbagh", icon: Utensils, cost: "₹150" },
  { time: "09:45 AM", label: "Lalbagh Botanical Garden", icon: MapPin, cost: "₹25" },
  { time: "11:00 AM", label: "Auto to Cubbon Park", icon: Car, cost: "₹45" },
  { time: "01:00 PM", label: "Lunch at Vidyarthi Bhavan", icon: Utensils, cost: "₹100" },
];

const STEPS = [
  { title: "Tell us your trip", body: "Destination, dates, budget, who's coming, and how you like to travel.", icon: Compass },
  { title: "Get a full day-by-day plan", body: "Sightseeing, meals, and transport between every stop — timed to the hour.", icon: Clock },
  { title: "Book as you go", body: "Open any hotel, ride, or activity on the real provider's site when you're ready.", icon: CheckCircle2 },
];

const TRUST = [
  { title: "Verified travel companions", body: "Every companion profile is identity-checked before they can match with you.", icon: Users },
  { title: "Built-in SOS", body: "One tap shares your live location with emergency contacts and nearby help.", icon: ShieldCheck },
  { title: "Transparent budget math", body: "See exactly where every rupee goes, with cheaper swaps suggested automatically.", icon: Wallet },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-sand-100 text-secondary-800">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-secondary-500 flex items-center justify-center">
            <Compass className="w-5 h-5 text-sand-100" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">Travel Saathi</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-medium text-secondary-600 hover:text-secondary-800 px-3 py-2">
            Log in
          </Link>
          <Link
            to="/signup"
            className="text-sm font-semibold bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-xl transition-colors"
          >
            Plan a trip
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-6">
        {/* Hero */}
        <section className="grid md:grid-cols-2 gap-10 items-center py-12 md:py-20">
          <div>
            <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight leading-[1.1] text-secondary-800">
              Your 3-day Goa trip, planned to the hour.
            </h1>
            <p className="mt-5 text-base md:text-lg text-secondary-500 max-w-md">
              Tell us where you're headed, your budget, and how you like to travel. We'll build the
              full itinerary — where to stay, what to see, where to eat, and how to get between it all.
            </p>
            <div className="mt-8 flex items-center gap-4">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold px-5 py-3 rounded-xl transition-colors"
              >
                Start planning <ArrowRight className="w-4 h-4" />
              </Link>
              <span className="text-sm text-secondary-400">Free to use. No card required.</span>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-sand-300 p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="font-display text-sm font-semibold text-secondary-700">Day 1 · Bangalore</span>
              <span className="text-xs font-mono text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md">₹320 so far</span>
            </div>
            <ol className="space-y-3">
              {SAMPLE_DAY.map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-sand-100 border border-sand-300 flex items-center justify-center flex-shrink-0">
                    <item.icon className="w-4 h-4 text-secondary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-secondary-800 truncate">{item.label}</p>
                    <p className="text-xs text-secondary-400">{item.time}</p>
                  </div>
                  <span className="text-xs font-mono text-secondary-500">{item.cost}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* How it works */}
        <section className="py-14 border-t border-sand-300">
          <h2 className="font-display text-2xl font-semibold text-center mb-10">How it works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((step, i) => (
              <div key={i} className="bg-white rounded-2xl border border-sand-300 p-6">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center mb-4">
                  <step.icon className="w-5 h-5 text-primary-600" />
                </div>
                <h3 className="font-semibold text-secondary-800 mb-1.5">{step.title}</h3>
                <p className="text-sm text-secondary-500 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust strip */}
        <section className="py-14 border-t border-sand-300">
          <div className="grid md:grid-cols-3 gap-6">
            {TRUST.map((item, i) => (
              <div key={i} className="flex gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-secondary-500 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4.5 h-4.5 text-sand-100" />
                </div>
                <div>
                  <h3 className="font-semibold text-secondary-800 text-sm">{item.title}</h3>
                  <p className="text-sm text-secondary-500 mt-1 leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 border-t border-sand-300 text-center">
          <h2 className="font-display text-3xl font-semibold mb-3">Ready to plan your next trip?</h2>
          <p className="text-secondary-500 mb-7">It takes about two minutes to get your first itinerary.</p>
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold px-6 py-3.5 rounded-xl transition-colors"
          >
            Plan my trip <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-sand-300 py-8 text-center text-xs text-secondary-400">
        Travel Saathi AI — Travel Operating System
      </footer>
    </div>
  );
}
