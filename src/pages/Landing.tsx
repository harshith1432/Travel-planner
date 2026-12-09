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
  Star,
  Zap,
  Sparkles,
} from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Describe your trip",
    body: "Tell us where you're going, your budget, dates, and travel style — in your own words or using our guided form.",
    icon: Compass,
    color: "primary",
  },
  {
    number: "02",
    title: "Get a hour-by-hour plan",
    body: "Our AI builds a complete day-by-day itinerary with timed activities, transport between stops, and cost estimates.",
    icon: Clock,
    color: "info",
  },
  {
    number: "03",
    title: "Book & go with confidence",
    body: "Open any hotel, ride, or activity on the real provider's site. Track expenses live and get AI budget suggestions.",
    icon: CheckCircle2,
    color: "success",
  },
];

const TRUST = [
  {
    title: "Verified companions",
    body: "Every travel companion profile is identity-verified before they can match with you.",
    icon: Users,
    badge: "New",
  },
  {
    title: "Built-in SOS",
    body: "One tap shares your live location with emergency contacts and nearby help.",
    icon: ShieldCheck,
    badge: "Live",
  },
  {
    title: "Transparent budget",
    body: "See exactly where every rupee goes, with cheaper swaps suggested automatically.",
    icon: Wallet,
    badge: "AI",
  },
];

const FEATURES = [
  {
    icon: Zap,
    title: "AI Trip Generation",
    desc: "Natural language → complete itinerary in seconds",
  },
  {
    icon: MapPin,
    title: "Smart Routing",
    desc: "Optimized transport between every stop",
  },
  {
    icon: Utensils,
    title: "Curated Food Spots",
    desc: "Local favorites matching your diet prefs",
  },
  {
    icon: Car,
    title: "Live Transport Links",
    desc: "One-tap booking for cabs, trains, flights",
  },
  {
    icon: ShieldCheck,
    title: "Safety First",
    desc: "SOS, safe zones, verified companions",
  },
  {
    icon: Sparkles,
    title: "Budget Optimizer",
    desc: "AI finds cheaper alternatives instantly",
  },
];

const STATS = [
  { value: "12K+", label: "Trips planned" },
  { value: "4.9★", label: "Average rating" },
  { value: "₹2.4Cr", label: "Money saved" },
  { value: "98%", label: "Would recommend" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-neutral-200" style={{ height: "var(--header-height)" }}>
        <div className="container-page flex h-full items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Travel Saathi Home">
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-semibold text-neutral-900">Travel Saathi</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
              Log in
            </Link>
            <Link to="/signup" className="btn btn-primary btn-sm">
              <Sparkles className="w-4 h-4" />
              Plan a trip free
            </Link>
          </div>
        </div>
      </nav>

      <main id="main-content">
        {/* Hero Section */}
        <section className="relative overflow-hidden section-lg pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="container-page">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left: Copy */}
              <div className="stagger-children">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-semibold mb-6 animate-in">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Now with AI Budget Optimizer & Verified Companions</span>
                </div>

                <h1 className="font-display text-fluid-3xl font-semibold tracking-tight text-neutral-900 text-balance leading-[1.1] mb-6 animate-in-delay-1">
                  Your trip, planned to the hour.
                </h1>

                <p className="text-fluid-base text-neutral-600 max-w-xl mb-8 animate-in-delay-2">
                  Tell us where you're headed, your budget, and how you like to travel. We'll build the
                  full itinerary — where to stay, what to see, where to eat, and how to get between it all.
                </p>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-in-delay-3">
                  <Link
                    to="/signup"
                    className="btn btn-primary btn-lg w-full sm:w-auto"
                  >
                    Start planning free
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link
                    to="#how-it-works"
                    className="btn btn-secondary btn-lg w-full sm:w-auto"
                  >
                    How it works
                  </Link>
                </div>

                <p className="text-sm text-neutral-500 mt-6 animate-in-delay-4">
                  No credit card required · Free forever · Cancel anytime
                </p>

                {/* Trust Indicators */}
                <div className="flex flex-wrap items-center gap-6 mt-8 animate-in-delay-4" role="list" aria-label="Trust indicators">
                  {STATS.map((stat, i) => (
                    <div key={i} className="flex flex-col gap-0.5" role="listitem">
                      <span className="font-display font-bold text-2xl sm:text-3xl text-neutral-900">{stat.value}</span>
                      <span className="text-xs text-neutral-500 font-medium">{stat.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Interactive Preview */}
              <div className="relative animate-in-delay-2">
                <div className="relative z-10">
                  {/* Main Preview Card */}
                  <div className="card card-elevated p-6 bg-white">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                          <MapPin className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-display font-semibold text-neutral-900">Day 1 · Goa</p>
                          <p className="text-xs text-neutral-500">3 activities · ₹2,840 estimated</p>
                        </div>
                      </div>
                      <span className="badge badge-primary">AI Generated</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { time: "08:00", activity: "Breakfast at Gunpowder", type: "Food", location: "Assagao", cost: "₹450", icon: Utensils, color: "orange" },
                        { time: "10:30", activity: "Explore Chapora Fort", type: "Sightseeing", location: "Chapora", cost: "Free", icon: MapPin, color: "primary" },
                        { time: "13:00", activity: "Lunch at Thalassa", type: "Food", location: "Vagator", cost: "₹850", icon: Utensils, color: "orange" },
                        { time: "15:30", activity: "Baga Beach sunset", type: "Sightseeing", location: "Baga", cost: "Free", icon: MapPin, color: "primary" },
                        { time: "19:30", activity: "Dinner at Britto's", type: "Food", location: "Baga", cost: "₹1,200", icon: Utensils, color: "orange" },
                      ].map((item, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50/50 hover:bg-neutral-50 transition-colors group"
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-${item.color}-100 text-${item.color}-600`}>
                            <item.icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-neutral-900 text-sm">{item.activity}</p>
                            <p className="text-xs text-neutral-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {item.location}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-semibold text-neutral-900 text-sm">{item.time}</p>
                            <p className="text-xs text-neutral-500">{item.cost}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 pt-5 border-t border-neutral-200 flex items-center justify-between">
                      <span className="text-sm text-neutral-600">Total estimated</span>
                      <span className="font-display font-bold text-xl text-primary-600">₹2,840</span>
                    </div>
                  </div>

                  {/* Feature Badges */}
                  <div className="absolute -bottom-6 -left-6 right-6 lg:left-auto lg:right-6 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:w-56 flex flex-wrap gap-3 justify-center lg:justify-start">
                    {FEATURES.slice(0, 3).map((f, i) => (
                      <div
                        key={i}
                        className="card p-4 bg-white/90 backdrop-blur-sm animate-in"
                        style={{ animationDelay: `${300 + i * 100}ms` }}
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center mb-3">
                          <f.icon className="w-5 h-5 text-primary-600" />
                        </div>
                        <p className="font-semibold text-neutral-900 text-sm">{f.title}</p>
                        <p className="text-xs text-neutral-500 mt-1">{f.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Decorative Background Elements */}
                <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
                  <div className="absolute top-1/4 right-10 w-72 h-72 bg-primary-100/50 rounded-full blur-3xl" />
                  <div className="absolute bottom-1/4 left-10 w-96 h-96 bg-primary-100/30 rounded-full blur-3xl" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="section bg-white border-y border-neutral-200">
          <div className="container-page">
            <div className="text-center max-w-2xl mx-auto mb-16 stagger-children">
              <span className="badge badge-outline text-neutral-600 border-neutral-300 mb-4 animate-in">How it works</span>
              <h2 className="font-display text-fluid-2xl font-semibold text-neutral-900 mb-4 animate-in-delay-1">Three steps to your perfect trip</h2>
              <p className="text-neutral-600 animate-in-delay-2">No complex forms. No guesswork. Just tell us what you want.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {STEPS.map((step, i) => (
                <article
                  key={i}
                  className="card p-7 relative group overflow-hidden stagger-children"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  {/* Step Number */}
                  <div className="absolute top-6 right-6 font-display font-bold text-5xl text-neutral-100">
                    {step.number}
                  </div>

                  {/* Icon */}
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 relative z-10 bg-${step.color}-100 text-${step.color}-600 group-hover:scale-110 transition-transform`}
                  >
                    <step.icon className="w-7 h-7" />
                  </div>

                  <h3 className="font-display font-semibold text-xl text-neutral-900 mb-3 relative z-10">{step.title}</h3>
                  <p className="text-neutral-600 relative z-10">{step.body}</p>

                  {/* Hover Accent */}
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-neutral-200 group-hover:bg-primary-500 transition-colors duration-300" />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="section bg-neutral-50">
          <div className="container-page">
            <div className="text-center max-w-2xl mx-auto mb-16 stagger-children">
              <span className="badge badge-outline text-neutral-600 border-neutral-300 mb-4 animate-in">Features</span>
              <h2 className="font-display text-fluid-2xl font-semibold text-neutral-900 mb-4 animate-in-delay-1">Everything you need for stress-free travel</h2>
              <p className="text-neutral-600 animate-in-delay-2">Powerful tools that work together seamlessly.</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((feature, i) => (
                <article
                  key={i}
                  className="card card-interactive p-6 stagger-children group"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="w-11 h-11 rounded-xl bg-primary-100 flex items-center justify-center mb-4 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                    <feature.icon className="w-5.5 h-5.5 text-primary-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-display font-semibold text-neutral-900 mb-2">{feature.title}</h3>
                  <p className="text-neutral-600 text-sm">{feature.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & Safety */}
        <section className="section bg-white border-y border-neutral-200">
          <div className="container-page">
            <div className="text-center max-w-2xl mx-auto mb-16 stagger-children">
              <span className="badge badge-outline text-neutral-600 border-neutral-300 mb-4 animate-in">Trust & Safety</span>
              <h2 className="font-display text-fluid-2xl font-semibold text-neutral-900 mb-4 animate-in-delay-1">Travel with complete peace of mind</h2>
              <p className="text-neutral-600 animate-in-delay-2">Safety isn't a feature — it's the foundation.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {TRUST.map((item, i) => (
                <article
                  key={i}
                  className="card p-7 relative stagger-children"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
                      <item.icon className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-display font-semibold text-neutral-900">{item.title}</h3>
                        {item.badge && (
                          <span className="badge badge-primary text-xs">{item.badge}</span>
                        )}
                      </div>
                      <p className="text-neutral-600">{item.body}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="section relative overflow-hidden">
          <div className="container-page">
            <div className="relative z-10">
              <div className="card card-elevated p-8 md:p-12 lg:p-16 bg-gradient-to-br from-primary-600 to-primary-800 text-white text-center">
                <div className="max-w-2xl mx-auto stagger-children">
                  <span className="badge badge-outline border-white/30 text-white mb-4 animate-in">Ready to travel smarter?</span>
                  <h2 className="font-display text-fluid-2xl font-semibold mb-5 animate-in-delay-1">Plan your next trip in minutes</h2>
                  <p className="text-primary-100 text-lg mb-8 animate-in-delay-2">Join thousands of travelers who plan with confidence. Free to start, no card required.</p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in-delay-3">
                    <Link to="/signup" className="btn btn-lg bg-white text-primary-700 hover:bg-neutral-50 w-full sm:w-auto">
                      <Sparkles className="w-5 h-5" />
                      Plan my trip free
                    </Link>
                    <Link to="#how-it-works" className="btn btn-lg btn-outline border-white/30 text-white hover:bg-white/10 w-full sm:w-auto">
                      Learn more
                    </Link>
                  </div>
                  <p className="text-primary-200 text-sm mt-6 animate-in-delay-4">No credit card · Free forever · 30-second signup</p>
                </div>
              </div>
            </div>

            {/* Background decoration */}
            <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl" />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-neutral-900 text-neutral-400 py-12 border-t border-neutral-800">
        <div className="container-page">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            <div className="lg:col-span-2">
              <Link to="/" className="flex items-center gap-2.5 mb-4" aria-label="Travel Saathi Home">
                <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
                  <Compass className="w-5 h-5 text-white" />
                </div>
                <span className="font-display font-semibold text-white">Travel Saathi</span>
              </Link>
              <p className="text-sm max-w-xs">Your trip, planned to the hour. AI-powered itineraries with real-time booking, budget tracking, and safety features.</p>
            </div>
            <nav aria-label="Product">
              <h4 className="font-semibold text-white mb-3">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/signup" className="hover:text-white transition-colors">Plan a Trip</Link></li>
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#safety" className="hover:text-white transition-colors">Safety</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
              </ul>
            </nav>
            <nav aria-label="Company">
              <h4 className="font-semibold text-white mb-3">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#about" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#blog" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#careers" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </nav>
            <nav aria-label="Legal">
              <h4 className="font-semibold text-white mb-3">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#privacy" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#terms" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><a href="#cookies" className="hover:text-white transition-colors">Cookie Policy</a></li>
              </ul>
            </nav>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-neutral-800">
            <p className="text-xs">© 2025 Travel Saathi. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-neutral-500 hover:text-white transition-colors" aria-label="Twitter">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#" className="text-neutral-500 hover:text-white transition-colors" aria-label="GitHub">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
              </a>
              <a href="#" className="text-neutral-500 hover:text-white transition-colors" aria-label="LinkedIn">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}