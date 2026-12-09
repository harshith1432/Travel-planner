import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, Sparkles, ArrowRight, Loader2 } from "lucide-react";

const INTERESTS = ["Nature", "Historical", "Shopping", "Photography", "Food", "Temples", "Adventure", "Museums", "Nightlife"];
const TRANSPORT_MODES = ["Bus", "Train", "Flight", "Cab", "Metro", "No Preference"];
const PACE_OPTIONS = ["Relaxed", "Moderate", "Packed"] as const;
const WAKE_OPTIONS = ["Early", "Standard", "Late"] as const;
const STYLE_OPTIONS = ["Budget", "Balanced", "Luxury"];
const FOOD_OPTIONS = ["No Preference", "Vegetarian", "Non Vegetarian", "Vegan", "Street Food", "Fine Dining"];
const HOTEL_OPTIONS = ["No Preference", "Budget Hotel", "3 Star", "4 Star", "5 Star", "Homestay"];
const MOBILITY_OPTIONS = ["None", "Limited walking", "Traveling with elderly", "Traveling with kids"];
const PEOPLE_OPTIONS = [
  { label: "Solo", count: 1 },
  { label: "2 People", count: 2 },
  { label: "Family", count: 4 },
  { label: "Friends", count: 4 },
  { label: "Group", count: 6 },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs font-semibold px-3.5 py-2 rounded-xl border transition-all ${
        active ? "bg-secondary-500 text-white border-secondary-500" : "bg-white text-secondary-600 border-sand-300 hover:border-primary-300"
      }`}
    >
      {children}
    </button>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="border-t border-sand-300 pt-6 mt-6 first:border-t-0 first:pt-0 first:mt-0">
      <h2 className="font-display text-base font-semibold text-secondary-800">{title}</h2>
      {subtitle && <p className="text-xs text-secondary-400 mt-0.5 mb-3">{subtitle}</p>}
      {!subtitle && <div className="mb-3" />}
      {children}
    </div>
  );
}

export default function TripCreate() {
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentLocation, setCurrentLocation] = useState("Mysore");
  const [destination, setDestination] = useState("Bangalore");
  const [durationDays, setDurationDays] = useState(2);
  const [arrivalTime, setArrivalTime] = useState("");
  const [departureTime, setDepartureTime] = useState("");

  const [peopleLabel, setPeopleLabel] = useState("2 People");

  const [budget, setBudget] = useState(5000);
  const [travelStyle, setTravelStyle] = useState("Balanced");
  const [pace, setPace] = useState<(typeof PACE_OPTIONS)[number]>("Moderate");

  const [foodPreference, setFoodPreference] = useState("No Preference");
  const [hotelPreference, setHotelPreference] = useState("No Preference");

  const [interests, setInterests] = useState<string[]>(["Food", "Photography"]);
  const [transportPreference, setTransportPreference] = useState<string[]>([]);
  const [mobilityConstraint, setMobilityConstraint] = useState("None");
  const [wakeTimePreference, setWakeTimePreference] = useState<(typeof WAKE_OPTIONS)[number]>("Standard");
  const [mustSeeText, setMustSeeText] = useState("");
  const [safetyFlag, setSafetyFlag] = useState(false);
  const [indoorOutdoorTolerance, setIndoorOutdoorTolerance] = useState("No Preference");

  const toggle = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const handleParseDescription = async () => {
    if (!description.trim()) return;
    setParsing(true);
    try {
      const res = await fetch("/api/trips/parse-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = await res.json();
      const p = data.parsed;
      if (p) {
        if (p.destination) setDestination(p.destination);
        if (p.currentLocation) setCurrentLocation(p.currentLocation);
        if (p.durationDays) setDurationDays(p.durationDays);
        if (p.budget) setBudget(p.budget);
        if (p.travelStyle) setTravelStyle(p.travelStyle);
        if (p.pace) setPace(p.pace);
        if (Array.isArray(p.interests)) setInterests(p.interests);
        if (p.foodPreference) setFoodPreference(p.foodPreference);
      }
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const peopleCount = PEOPLE_OPTIONS.find((p) => p.label === peopleLabel)?.count ?? 1;
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLocation,
          destination,
          budget,
          durationDays,
          travelersCount: peopleCount,
          travelStyle,
          pace,
          wakeTimePreference,
          arrivalTime: arrivalTime || undefined,
          departureTime: departureTime || undefined,
          mobilityConstraint,
          mustSee: mustSeeText.split(",").map((s) => s.trim()).filter(Boolean),
          safetyFlag,
          indoorOutdoorTolerance,
          interests,
          foodPreference,
          hotelPreference,
          transportPreference,
        }),
      });
      if (!res.ok) throw new Error("Could not create your trip. Please try again.");
      const data = await res.json();
      navigate(`/trips/${data.tripId}`);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand-100">
      <header className="bg-white border-b border-sand-300">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-secondary-500 flex items-center justify-center">
            <Compass className="w-4.5 h-4.5 text-sand-100" />
          </div>
          <span className="font-display font-semibold text-secondary-800">Plan a new trip</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl border border-primary-200 p-5 mb-6">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-secondary-800 mb-2">
            <Sparkles className="w-4 h-4 text-primary-500" /> Describe your trip in your own words (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Weekend trip to Coorg under ₹3000, love nature and waterfalls"
            className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-300"
            rows={2}
          />
          <button
            type="button"
            onClick={handleParseDescription}
            disabled={parsing || !description.trim()}
            className="mt-2 text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:opacity-50 flex items-center gap-1.5"
          >
            {parsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Fill the form for me
          </button>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-sand-300 p-6">
          {error && <div className="mb-4 text-sm text-primary-700 bg-primary-50 border border-primary-200 rounded-xl px-3 py-2.5">{error}</div>}

          <Section title="Where & when">
            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Starting from</label>
                <input
                  value={currentLocation}
                  onChange={(e) => setCurrentLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Destination</label>
                <input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Days</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Arrival time (optional)</label>
                <input
                  type="time"
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Departure time (optional)</label>
                <input
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>
            </div>
          </Section>

          <Section title="Who's traveling">
            <div className="flex flex-wrap gap-2.5">
              {PEOPLE_OPTIONS.map((p) => (
                <Chip key={p.label} active={peopleLabel === p.label} onClick={() => setPeopleLabel(p.label)}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title="Budget & style">
            <div className="mb-4">
              <div className="flex justify-between text-xs font-mono mb-2">
                <span className="text-secondary-400">₹1,000</span>
                <span className="text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md">₹{budget.toLocaleString()}</span>
                <span className="text-secondary-400">₹1,00,000</span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-primary-500"
              />
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value) || 1000)}
                className="mt-2 w-32 px-3 py-1.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-lg text-sm font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2.5 mb-4">
              {STYLE_OPTIONS.map((s) => (
                <Chip key={s} active={travelStyle === s} onClick={() => setTravelStyle(s)}>
                  {s}
                </Chip>
              ))}
            </div>
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Pace</label>
            <div className="flex flex-wrap gap-2.5">
              {PACE_OPTIONS.map((p) => (
                <Chip key={p} active={pace === p} onClick={() => setPace(p)}>
                  {p}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title="Food & stay">
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Food preference</label>
            <div className="flex flex-wrap gap-2.5 mb-4">
              {FOOD_OPTIONS.map((f) => (
                <Chip key={f} active={foodPreference === f} onClick={() => setFoodPreference(f)}>
                  {f}
                </Chip>
              ))}
            </div>
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Hotel preference</label>
            <div className="flex flex-wrap gap-2.5">
              {HOTEL_OPTIONS.map((h) => (
                <Chip key={h} active={hotelPreference === h} onClick={() => setHotelPreference(h)}>
                  {h}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title="Preferences">
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Interests</label>
            <div className="flex flex-wrap gap-2.5 mb-4">
              {INTERESTS.map((i) => (
                <Chip key={i} active={interests.includes(i)} onClick={() => toggle(interests, setInterests, i)}>
                  {i}
                </Chip>
              ))}
            </div>

            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Transport preference</label>
            <div className="flex flex-wrap gap-2.5 mb-4">
              {TRANSPORT_MODES.map((t) => (
                <Chip key={t} active={transportPreference.includes(t)} onClick={() => toggle(transportPreference, setTransportPreference, t)}>
                  {t}
                </Chip>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Wake-up preference</label>
                <div className="flex flex-wrap gap-2">
                  {WAKE_OPTIONS.map((w) => (
                    <Chip key={w} active={wakeTimePreference === w} onClick={() => setWakeTimePreference(w)}>
                      {w}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Mobility</label>
                <select
                  value={mobilityConstraint}
                  onChange={(e) => setMobilityConstraint(e.target.value)}
                  className="w-full px-3 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                >
                  {MOBILITY_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Must-see places (comma separated, optional)</label>
              <input
                value={mustSeeText}
                onChange={(e) => setMustSeeText(e.target.value)}
                placeholder="e.g. Mysore Palace, Chamundi Hill"
                className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Indoor/outdoor tolerance</label>
              <div className="flex flex-wrap gap-2.5">
                {["No Preference", "Prefer indoor", "Prefer outdoor"].map((o) => (
                  <Chip key={o} active={indoorOutdoorTolerance === o} onClick={() => setIndoorOutdoorTolerance(o)}>
                    {o}
                  </Chip>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-secondary-700">
              <input type="checkbox" checked={safetyFlag} onChange={(e) => setSafetyFlag(e.target.checked)} className="w-4 h-4 accent-primary-500" />
              Enable solo / women-safety mode (avoids late-night walking, prefers verified cabs after dark)
            </label>
          </Section>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-8 bg-primary-500 hover:bg-primary-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Building your itinerary…
              </>
            ) : (
              <>
                Build my itinerary <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
