import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Plus, MapPin, Wallet, ArrowRight, LogOut, Calendar, TrendingUp, Settings, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import { useToaster } from "../components/Toaster";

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
  const { toast } = useToaster();
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/trips")
      .then((res) => res.json())
      .then((data) => setTrips(data.trips || []))
      .catch(() => toast({ type: "error", title: "Failed to load trips" }))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/trips/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Delete failed with status ${res.status}`);
      setTrips((prev) => prev.filter((t) => t.id !== id));
      toast({ type: "success", title: "Trip deleted" });
    } catch {
      toast({ type: "error", title: "Could not delete trip", message: "Please try again." });
    }
    setDeleting(false);
    setDeleteConfirm(null);
  };

  const activeTrip = trips[0];
  const pastTrips = trips.slice(1);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header
        title="Your Trips"
        subtitle={trips.length ? `${trips.length} trip${trips.length !== 1 ? "s" : ""} planned` : "Start your first adventure"}
        actions={
          <Link to="/trips/new" className="btn btn-primary btn-sm hidden sm:inline-flex">
            <Plus className="w-4 h-4" />
            New Trip
          </Link>
        }
      />

      <main className="container-page py-8">
        {/* Empty State / New Trip CTA */}
        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="w-10 h-10 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : trips.length === 0 ? (
          <div className="card card-elevated p-10 md:p-14 text-center stagger-children">
            <div className="w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-6">
              <Compass className="w-10 h-10 text-primary-600" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-neutral-900 mb-3">No trips yet</h2>
            <p className="text-neutral-600 mb-8 max-w-md mx-auto">Plan your first trip and we'll build a complete hour-by-hour itinerary for you.</p>
            <Link to="/trips/new" className="btn btn-primary btn-lg inline-flex">
              <Plus className="w-5 h-5" />
              Create your first trip
            </Link>
          </div>
        ) : (
          <>
            {/* Active Trip Card */}
            <section className="mb-8 animate-in">
              <div className="card card-elevated p-6 overflow-hidden">
                <Link
                  to={`/trips/${activeTrip.id}`}
                  className="block hover:bg-neutral-50/50 transition-colors rounded-xl -m-6 p-6"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-start gap-5">
                      <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center shrink-0">
                        <MapPin className="w-8 h-8 text-primary-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="badge badge-primary">{activeTrip.planName}</span>
                          {activeTrip.status === "active" && (
                            <span className="badge badge-success">Active</span>
                          )}
                        </div>
                        <h3 className="font-display text-xl font-semibold text-neutral-900">
                          {activeTrip.currentLocation} → {activeTrip.destination}
                        </h3>
                        <p className="text-neutral-500 mt-1 flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {activeTrip.durationDays} day{activeTrip.durationDays !== 1 ? "s" : ""} • Created {formatDate(activeTrip.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 lg:gap-8 shrink-0">
                      <div className="text-center lg:text-right">
                        <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Budget Used</p>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-display font-bold text-2xl text-neutral-900">₹{activeTrip.estimatedTotalCost.toLocaleString()}</span>
                          <span className="text-neutral-400 font-mono">/ ₹{activeTrip.totalBudget.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="w-20 h-20 lg:w-24 lg:h-24 relative shrink-0">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="48"
                            cy="48"
                            r="42"
                            fill="none"
                            stroke="var(--color-neutral-200)"
                            strokeWidth="6"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r="42"
                            fill="none"
                            stroke="var(--color-primary-500)"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={264}
                            strokeDashoffset={264 * (1 - Math.min(activeTrip.estimatedTotalCost / activeTrip.totalBudget, 1))}
                            className="transition-all duration-1000 ease-out"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="font-display font-bold text-neutral-900">
                            {Math.round((activeTrip.estimatedTotalCost / activeTrip.totalBudget) * 100)}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-primary-600 font-semibold">
                        Continue planning
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </Link>
                <div className="relative mt-6 pt-4 -mb-2 border-t border-neutral-200 flex justify-end">
                  <button
                    onClick={() => setDeleteConfirm(activeTrip.id)}
                    className="btn btn-ghost btn-sm hover:text-danger-600"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete trip
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="mb-8 animate-in-delay-1">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to="/trips/new" className="card card-interactive p-5 flex items-center gap-4 group">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition-colors">
                    <Plus className="w-6 h-6 text-primary-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900">New Trip</p>
                    <p className="text-xs text-neutral-500">Plan a new adventure</p>
                  </div>
                </Link>
                <Link to={`/trips/${activeTrip.id}?tab=budget`} className="card card-interactive p-5 flex items-center gap-4 group">
                  <div className="w-12 h-12 rounded-xl bg-success-50 flex items-center justify-center group-hover:bg-success-600 group-hover:text-white transition-colors">
                    <Wallet className="w-6 h-6 text-success-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900">Budget</p>
                    <p className="text-xs text-neutral-500">Track expenses live</p>
                  </div>
                </Link>
                <Link to={`/trips/${activeTrip.id}?tab=safety`} className="card card-interactive p-5 flex items-center gap-4 group">
                  <div className="w-12 h-12 rounded-xl bg-danger-50 flex items-center justify-center group-hover:bg-danger-600 group-hover:text-white transition-colors">
                    <TrendingUp className="w-6 h-6 text-danger-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900">Safety</p>
                    <p className="text-xs text-neutral-500">Call 112 or send your location</p>
                  </div>
                </Link>
                <Link to={`/trips/${activeTrip.id}?tab=companions`} className="card card-interactive p-5 flex items-center gap-4 group">
                  <div className="w-12 h-12 rounded-xl bg-info-50 flex items-center justify-center group-hover:bg-info-600 group-hover:text-white transition-colors">
                    <Settings className="w-6 h-6 text-info-600 group-hover:text-white transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900">Companions</p>
                    <p className="text-xs text-neutral-500">Find travel buddies</p>
                  </div>
                </Link>
              </div>
            </section>

            {/* Past Trips */}
            {pastTrips.length > 0 && (
              <section animate-in-delay-2>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-lg font-semibold text-neutral-900">Previous trips</h2>
                  <span className="text-sm text-neutral-500">{pastTrips.length} trip{pastTrips.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pastTrips.map((trip) => (
                    <article
                      key={trip.id}
                      className="card card-interactive p-5 group relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-neutral-900 truncate">
                            {trip.currentLocation} → {trip.destination}
                          </p>
                          <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {trip.durationDays} day{trip.durationDays !== 1 ? "s" : ""} • ₹{trip.totalBudget.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDeleteConfirm(trip.id);
                            }}
                            className="p-2 rounded-lg text-neutral-400 hover:text-danger-600 hover:bg-danger-50 transition-colors"
                            aria-label="Delete trip"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-neutral-200 flex items-center justify-between">
                        <span className="text-xs font-mono text-neutral-500">{formatDate(trip.createdAt)}</span>
                        <span className="text-xs font-semibold text-primary-600 flex items-center gap-1">
                          View details
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="modal-overlay" onClick={() => setDeleteConfirm(null)} role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h3 id="delete-title" className="font-display text-lg font-semibold text-neutral-900 mb-2">Delete trip?</h3>
                <p className="text-neutral-600 mb-6">This will permanently remove the trip and all its data. This action cannot be undone.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteConfirm(null)} className="btn btn-secondary">Cancel</button>
                  <button onClick={() => handleDelete(deleteConfirm)} disabled={deleting} className="btn btn-danger">Delete trip</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}