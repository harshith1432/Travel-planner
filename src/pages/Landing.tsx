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
  Play,
  Mail,
} from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Describe your trip",
    body: "Tell us where you're going, your budget, dates, and travel style — in your own words or using our guided form.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Get a hour-by-hour plan",
    body: "Our AI builds a complete day-by-day itinerary with timed activities, transport between stops, and cost estimates.",
    icon: Clock,
  },
  {
    number: "03",
    title: "Book & go with confidence",
    body: "Open any hotel, ride, or activity on the real provider's site. Track expenses live and get AI budget suggestions.",
    icon: CheckCircle2,
  },
];

const SERVICES = [
  {
    icon: MapPin,
    title: "Calculated Weather",
    desc: "But I must explain to you how all this mistaken idea of denouncing pleasure.",
  },
  {
    icon: Clock,
    title: "Best Flights",
    desc: "But I must explain to you how all this mistaken idea of denouncing pleasure.",
  },
  {
    icon: Utensils,
    title: "Local Events",
    desc: "But I must explain to you how all this mistaken idea of denouncing pleasure.",
  },
  {
    icon: ShieldCheck,
    title: "Customisation",
    desc: "But I must explain to you how all this mistaken idea of denouncing pleasure.",
  },
];

const DESTINATIONS = [
  {
    image: "https://images.unsplash.com/photo-1543336538-d984039bc551?w=400&h=250&fit=crop",
    name: "Rome, Italy",
    price: "$520",
    days: "12 day trip",
  },
  {
    image: "https://images.unsplash.com/photo-1513570744273-7b1c49419588?w=400&h=250&fit=crop",
    name: "London, UK",
    price: "$440",
    days: "11 day trip",
  },
  {
    image: "https://images.unsplash.com/photo-1469854423322-4ceb9e491c06?w=400&h=250&fit=crop",
    name: "Full Europe",
    price: "$876",
    days: "23 day trip",
  },
];

const PARTNERS = ["Expedia", "JetBlue", "Orbitz", "Qatar Airways", "Delta"];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-neutral-200" style={{ height: "var(--header-height)" }}>
        <div className="container-page flex h-full items-center justify-between">
          <Link to="/" className="flex items-center gap-1" aria-label="Jadoo Home">
            <span className="font-display font-bold text-2xl text-neutral-900 tracking-tight">Jadoo</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-600">
            <Link to="#" className="hover:text-primary-600 transition-colors">Destinations</Link>
            <Link to="#" className="hover:text-primary-600 transition-colors">Hotels</Link>
            <Link to="#" className="hover:text-primary-600 transition-colors">Flights</Link>
            <Link to="#" className="hover:text-primary-600 transition-colors">Bookings</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-neutral-600 hover:text-primary-600 transition-colors">
              Login
            </Link>
            <Link to="/signup" className="btn btn-primary btn-sm">
              Sign up
            </Link>
            <div className="text-sm font-medium text-neutral-500 cursor-pointer hover:text-primary-600">
              EN <span className="ml-1">▼</span>
            </div>
          </div>
        </div>
      </nav>

      <main id="main-content">
        {/* Hero Section */}
        <section className="relative section-lg pt-24 pb-32 sm:pt-32 sm:pb-40 overflow-hidden">
          <div className="container-page">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left: Copy */}
              <div className="stagger-children relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-semibold mb-8 animate-in">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>New: AI Budget Optimizer & Verified Companions</span>
                </div>

                <span className="text-xs font-medium text-primary-600 uppercase tracking-widest mb-4 block animate-in-delay-1">
                  Best destinations around the world
                </span>

                <h1 className="font-display text-fluid-3xl font-semibold tracking-tight text-neutral-900 leading-[1.1] mb-6 animate-in-delay-2">
                  Travel, enjoy<span className="relative inline-block"> and live a new </span><br />
                  and full life
                </h1>

                <p className="text-neutral-600 max-w-md mb-8 animate-in-delay-3 leading-relaxed text-sm sm:text-base">
                  Built Wicket longer admire do barton vanity itself do in it. Preferred to sportsmen it engrossed listening. Park gate
                  sell they west hard for the.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 animate-in-delay-4">
                  <Link
                    to="/signup"
                    className="btn btn-primary btn-lg w-full sm:w-auto"
                  >
                    Find out more
                  </Link>
                  <Link
                    to="#how-it-works"
                    className="btn btn-secondary btn-lg w-full sm:w-auto inline-flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5" />
                    Play Demo
                  </Link>
                </div>

                {/* Trust indicators */}
                <div className="flex items-center gap-6 mt-10 animate-in-delay-4">
                  <div className="flex items-center gap-1.5 text-sm text-neutral-500">
                    <Compass className="w-4 h-4 text-primary-500" />
                    <span>12K+ Trips planned</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-neutral-500">
                    <Star className="w-4 h-4 text-amber-400" />
                    <span>4.9★ Average rating</span>
                  </div>
                </div>
              </div>

              {/* Right: Hero Image */}
              <div className="relative z-10 animate-in-delay-2">
                <div className="relative">
                  <img
                    src="https://images.unsplash.com/photo-1526556479540-b67c4272f075?w=800&q=80"
                    alt="Traveler with backpack sitting on suitcase"
                    className="w-full h-auto rounded-2xl shadow-xl object-cover"
                    style={{ maxHeight: "560px" }}
                    crossOrigin="anonymous"
                    onError={(e) => {
                      e.currentTarget.src = "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80";
                    }}
                  />
                  {/* Decorative planes */}
                  <div className="absolute -top-10 -left-10 w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center animate-bounce">
                    <span className="text-xs font-bold text-white">✈</span>
                  </div>
                  <div className="absolute top-20 right-10 w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center animate-bounce" style={{ animationDelay: "500ms" }}>
                    <span className="text-[10px] font-bold text-white">✈</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-neutral-50 border-y border-neutral-200 section-sm">
          <div className="container-page">
            <div className="text-center max-w-2xl mx-auto mb-14 stagger-children">
              <span className="text-xs font-medium text-primary-600 uppercase tracking-widest mb-4 block animate-in">How it works</span>
              <h2 className="font-display text-fluid-2xl font-semibold text-neutral-900 mb-4 animate-in-delay-1">Book Your Next Trip In 3 Easy Steps</h2>
              <p className="text-neutral-600 animate-in-delay-2">Simple, fast, and stress-free travel planning.</p>
            </div>

            <div className="grid sm:grid-cols-3 gap-8">
              {STEPS.map((step, i) => (
                <article key={i} className="stagger-children" style={{ animationDelay: `${i * 100}ms` }}>
                  <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center mb-4">
                    <step.icon className="w-5 h-5 text-primary-600" />
                  </div>
                  <span className="text-xs font-medium text-primary-600 uppercase tracking-wider mb-2 block">{step.number}</span>
                  <h3 className="font-display font-semibold text-lg text-neutral-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{step.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Right Sidebar Preview */}
        <section className="bg-neutral-50 py-16 border-y border-neutral-200">
          <div className="container-page">
            {/* Services */}
            <div className="mb-16">
              <div className="flex justify-between items-end mb-8">
                <h2 className="font-display text-xl font-semibold text-neutral-900">We Offer Best Services</h2>
                <a href="#" className="text-sm font-medium text-primary-600 hover:text-primary-700">View all →</a>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {SERVICES.map((service, i) => (
                  <div key={i} className="card p-6 text-center hover:border-primary-200 transition-colors stagger-children" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
                      <service.icon className="w-6 h-6 text-primary-600" />
                    </div>
                    <h3 className="font-medium text-neutral-900 mb-2">{service.title}</h3>
                    <p className="text-xs text-neutral-500 leading-relaxed">{service.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Destinations */}
            <div className="mb-16">
              <div className="flex justify-between items-end mb-8">
                <h2 className="font-display text-xl font-semibold text-neutral-900">Top Destinations</h2>
                <a href="#" className="text-sm font-medium text-primary-600 hover:text-primary-700">View all →</a>
              </div>
              <div className="grid sm:grid-cols-3 gap-6">
                {DESTINATIONS.map((dest, i) => (
                  <article key={i} className="group stagger-children" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="relative h-32 rounded-xl overflow-hidden mb-3 group-hover:scale-105 transition-transform duration-300">
                      <img
                        src={dest.image}
                        alt={dest.name}
                        className="w-full h-full object-cover"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1469854423322-4ceb9e491c06?w=400&h=250&fit=crop";
                        }}
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                    </div>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium text-neutral-900">{dest.name}</h3>
                        <p className="text-xs text-neutral-500">{dest.days}</p>
                      </div>
                      <span className="badge badge-primary">from {dest.price}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Booking Steps (from image) */}
            <div className="mb-16">
              <h2 className="font-display text-xl font-semibold text-neutral-900 mb-8">Book Your Next Trip In 3 Easy Steps</h2>
              <div className="grid sm:grid-cols-3 gap-6">
                {[
                  { icon: "✈", title: "Choose Destination", desc: "But I must explain to you how all this mistaken idea of denouncing pleasure." },
                  { icon: "🏨", title: "Make Payment", desc: "But I must explain to you how all this mistaken idea of denouncing pleasure." },
                  { icon: "📋", title: "Book Airport in details", desc: "But I must explain to you how all this mistaken idea of denouncing pleasure." },
                ].map((step, i) => (
                  <div key={i} className="card p-6 flex items-center gap-4 stagger-children" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center text-primary-600 font-bold text-lg">
                      {step.icon}
                    </div>
                    <div>
                      <h4 className="font-medium text-neutral-900 mb-1">{step.title}</h4>
                      <p className="text-xs text-neutral-500 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Testimonials */}
            <div className="mb-16">
              <h2 className="font-display text-xl font-semibold text-neutral-900 mb-8">What People Say About Us.</h2>
              <div className="grid sm:grid-cols-2 gap-6">
                {[
                  {
                    name: "Katlin Rogers",
                    role: "CEO at Founder",
                    text: "To take a trivial example, which of us ever undertakes laborious physical exercise.",
                    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
                    stars: 5,
                  },
                  {
                    name: "Chris Thomson",
                    role: "CEO at Founder",
                    text: "To take a trivial example, which of us ever undertakes laborious physical exercise.",
                    avatar: "https://images.unsplash.com/photo-1507003211169-0a1272c8e047?w=100&h=100&fit=crop",
                    stars: 5,
                  },
                ].map((t, i) => (
                  <div key={i} className="card p-6 stagger-children" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="flex items-center gap-3 mb-4">
                      <img
                        src={t.avatar}
                        alt={t.name}
                        className="w-10 h-10 rounded-full object-cover"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop";
                        }}
                      />
                      <div>
                        <h4 className="font-medium text-neutral-900">{t.name}</h4>
                        <p className="text-xs text-neutral-500">{t.role}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 text-amber-400 mb-4">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <span key={s} className="text-xs">{s <= t.stars ? "★" : "☆"}</span>
                      ))}
                    </div>
                    <p className="text-sm text-neutral-600 leading-relaxed italic">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Partner Logos */}
            <div className="border-t border-neutral-200 pt-12 pb-8">
              <p className="text-xs text-neutral-400 text-center mb-8 uppercase tracking-widest">Trusted by</p>
              <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-60 grayscale">
                {PARTNERS.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 cursor-default hover:opacity-100 transition-opacity group">
                    <span className="text-xs font-semibold text-neutral-600 group-hover:text-neutral-900">{p}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="section-sm">
          <div className="container-page">
            <div className="card card-elevated p-8 md:p-12 lg:p-16 text-center bg-primary-900 text-white rounded-3xl">
              <h2 className="font-display text-fluid-2xl font-semibold mb-4 animate-in">Ready to plan your next trip?</h2>
              <p className="text-primary-100 mb-8 max-w-md mx-auto text-sm animate-in-delay-1">Join thousands of travelers who plan with confidence. Free to start, no card required.</p>
              <Link to="/signup" className="btn btn-primary btn-lg animate-in-delay-2">
                Plan my trip free <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-neutral-900 text-neutral-400 py-12 border-t border-neutral-800">
          <div className="container-page">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
              <div className="lg:col-span-2">
                <Link to="/" className="flex items-center gap-1 mb-4" aria-label="Jadoo Home">
                  <span className="font-display font-bold text-2xl text-white tracking-tight">Jadoo</span>
                </Link>
                <p className="text-sm max-w-xs">Built Wicket longer admire do barton vanity itself do in it. Preferred to sportsmen it engrossed listening.</p>
              </div>
              <nav aria-label="Product">
                <h4 className="font-semibold text-white mb-3">Product</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">Destinations</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Hotels</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Flights</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Bookings</a></li>
                </ul>
              </nav>
              <nav aria-label="Company">
                <h4 className="font-semibold text-white mb-3">Company</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                </ul>
              </nav>
              <nav aria-label="Legal">
                <h4 className="font-semibold text-white mb-3">Legal</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></li>
                </ul>
              </nav>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-neutral-800">
              <p className="text-xs">© 2025 Travel Saathi. All rights reserved.</p>
              <div className="flex items-center gap-6">
                <a href="#" className="text-neutral-500 hover:text-white transition-colors" aria-label="Twitter">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="#" className="text-neutral-500 hover:text-white transition-colors" aria-label="Instagram">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" stroke="currentColor" strokeWidth="2"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37zm0-6.47a2.47 2.47 0 10-2.47 2.47 2.47 2.47 0 002.47-2.47z"/></svg>
                </a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}