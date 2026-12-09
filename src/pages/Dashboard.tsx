import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Plus, MapPin, Wallet, ArrowRight, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface TripSummary {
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
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/trips")
      .then((res) => res.json())
      .then((data) => setTrips(data.trips || []))
      .finally(() => setLoading(false));
  }, []);

  const activeTrip = trips[0];
  const pastTrips = trips.slice(1);

  return (
    <div className="min-h-screen bg-sand-100">
      <header className="bg-white border-b border-sand-300 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-secondary-500 flex items-center justify-center">
              <Compass className="w-4.5 h-4.5 text-sand-100" />
            </div>
            <span className="font-display font-semibold text-secondary-800">Travel Saathi</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-secondary-500 hidden sm:inline">{user?.name}</span>
            <button
              onClick={() => logout()}
              className="text-sm text-secondary-500 hover:text-secondary-800 flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-2xl font-semibold text-secondary-800">Your trips</h1>
          <Link
            to="/trips/new"
            className="inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" /> New trip
          </Link>
        </div>

        {loading ? (
          <div className="text-sm text-secondary-400">Loading your trips…</div>
        ) : !activeTrip ? (
          <div className="bg-white rounded-2xl border border-sand-300 p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-6 h-6 text-primary-600" />
            </div>
            <h2 className="font-display text-lg font-semibold text-secondary-800 mb-1.5">No trips yet</h2>
            <p className="text-sm text-secondary-500 mb-6">Plan your first trip and we'll build the full itinerary for you.</p>
            <Link
              to="/trips/new"
              className="inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
            >
              Create your first trip <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            <Link
              to={`/trips/${activeTrip.id}`}
              className="block bg-white rounded-2xl border border-sand-300 p-6 hover:border-primary-300 transition-colors mb-8"
            >
              <div className="flex items-start justify-between gap-6 flex-wrap">
                <div>
                  <span className="text-xs font-mono text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md">{activeTrip.planName}</span>
                  <h2 className="font-display text-xl font-semibold text-secondary-800 mt-2">
                    {activeTrip.currentLocation} → {activeTrip.destination}
                  </h2>
                  <p className="text-sm text-secondary-500 mt-1">{activeTrip.durationDays} day(s)</p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Wallet className="w-4 h-4 text-secondary-400" />
                  <span className="font-mono text-secondary-700">
                    ₹{activeTrip.estimatedTotalCost} / ₹{activeTrip.totalBudget}
                  </span>
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600">
                Continue planning <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>

            {pastTrips.length > 0 && (
              <>
                <h3 className="text-sm font-semibold text-secondary-500 mb-3">Other trips</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pastTrips.map((trip) => (
                    <Link
                      key={trip.id}
                      to={`/trips/${trip.id}`}
                      className="bg-white rounded-xl border border-sand-300 p-4 hover:border-primary-300 transition-colors"
                    >
                      <p className="text-sm font-semibold text-secondary-800">
                        {trip.currentLocation} → {trip.destination}
                      </p>
                      <p className="text-xs text-secondary-400 mt-1">{trip.durationDays} day(s) · ₹{trip.totalBudget}</p>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </>
        )}

      </main>
    </div>
  );
}
