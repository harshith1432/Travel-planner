import React, { useState, useMemo } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  ShoppingBag,
  Coffee,
  Train,
  Camera,
  Activity,
  ArrowRight,
  Sparkles,
  ExternalLink,
  MoreHorizontal,
  MapPin as MapPinIcon,
} from "lucide-react";
import { buildTransportActions } from "../lib/bookingLinks";

interface ItineraryTimelineProps {
  dayByDay: any[];
  onBookItem: (activity: any) => void;
  bookingLoading: string | null;
}

const TYPE_CONFIG = {
  Food: { icon: Coffee, color: "orange", bg: "bg-orange-50", border: "border-orange-100", text: "text-orange-700" },
  Transport: { icon: Train, color: "indigo", bg: "bg-indigo-50", border: "border-indigo-100", text: "text-indigo-700" },
  Shopping: { icon: ShoppingBag, color: "pink", bg: "bg-pink-50", border: "border-pink-100", text: "text-pink-700" },
  Sightseeing: { icon: Camera, color: "primary", bg: "bg-primary-50", border: "border-primary-100", text: "text-primary-700" },
  Hotel: { icon: MapPinIcon, color: "sky", bg: "bg-sky-50", border: "border-sky-100", text: "text-sky-700" },
} as const;

export default function ItineraryTimeline({
  dayByDay = [],
  onBookItem,
  bookingLoading,
}: ItineraryTimelineProps) {
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [expandedActivities, setExpandedActivities] = useState<Set<string>>(new Set());

  if (!dayByDay || dayByDay.length === 0) {
    return (
      <div className="card p-10 text-center flex flex-col items-center justify-center min-h-[300px]">
        <Calendar className="w-12 h-12 text-neutral-300 mb-3 animate-pulse" />
        <h4 className="text-lg font-bold text-neutral-700">No Itinerary Yet</h4>
        <p className="text-neutral-400 text-sm max-w-sm mt-1">
          Tell Travel Saathi your starting point, destination, budget, and travel style to generate a custom trip.
        </p>
      </div>
    );
  }

  const activeDay = dayByDay[activeDayIndex] || dayByDay[0];

  const getTypeConfig = (type: string) => {
    return TYPE_CONFIG[type as keyof typeof TYPE_CONFIG] || {
      icon: Activity,
      color: "neutral",
      bg: "bg-neutral-50",
      border: "border-neutral-100",
      text: "text-neutral-700",
    };
  };

  const formatDuration = (mins: number) => {
    if (!mins) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Day Selector */}
      {dayByDay.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4" role="tablist" aria-label="Trip days">
          {dayByDay.map((day, idx) => (
            <button
              key={day.dayNumber}
              onClick={() => setActiveDayIndex(idx)}
              role="tab"
              aria-selected={activeDayIndex === idx}
              className={`btn whitespace-nowrap gap-2 transition-all ${
                activeDayIndex === idx ? "btn-primary" : "btn-secondary"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Day {day.dayNumber}
            </button>
          ))}
        </div>
      )}

      {/* Day Header */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 bg-primary-50 border border-primary-100 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Day {activeDay.dayNumber} · {activeDay.title}
            </span>
            <p className="text-sm text-neutral-500 mt-2 flex items-center gap-1.5 font-medium">
              <Calendar className="w-4 h-4" />
              {activeDay.date}
            </p>
          </div>
          <div className="flex items-center gap-3 sm:ml-auto">
            <span className="text-xs font-mono text-neutral-500">Simulated Duration</span>
            <span className="font-mono font-bold text-neutral-900 bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl">
              {activeDay.activities?.length || 0} activities
            </span>
          </div>
        </div>
      </div>

      {/* Vertical Timeline */}
      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-neutral-200" aria-hidden="true" />

        {activeDay.activities?.map((act: any, idx: number) => {
          const isBooked = act.bookingStatus === "booked";
          const isBookingAvailable = act.bookingStatus === "available";
          const isLoading = bookingLoading === act.id;
          const activityId = act.id || `act-${idx}`;

          const leg = act.transportFromPrevious;
          const prevAct = idx > 0 ? activeDay.activities[idx - 1] : null;
          const hasCoords = act.lat != null && act.lon != null;
          const actions =
            leg && hasCoords
              ? buildTransportActions(
                  leg.mode,
                  prevAct?.lat != null && prevAct?.lon != null
                    ? { lat: prevAct.lat, lon: prevAct.lon, name: prevAct.location }
                    : null,
                  { lat: act.lat, lon: act.lon, name: act.location }
                )
              : [];

          const typeConfig = getTypeConfig(act.type);
          const TypeIcon = typeConfig.icon;

          return (
            <div key={activityId} className="relative pb-6" style={{ minHeight: "80px" }}>
              {/* Transport Leg */}
              {idx > 0 && leg && (
                <div className="absolute left-6 top-0 h-8 w-0.5 bg-neutral-200" aria-hidden="true" />
              )}
              {idx > 0 && leg && (
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-14 text-xs font-medium text-neutral-500">
                  <span className="flex items-center gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 text-primary-500" />
                    <span className="font-mono">{leg.mode}</span>
                    <span className="text-neutral-300">·</span>
                    <span>{leg.distanceKm} km</span>
                    <span className="text-neutral-300">·</span>
                    <span>{leg.estMinutes} min</span>
                    {leg.estCost > 0 && (
                      <>
                        <span className="text-neutral-300">·</span>
                        <span className="font-mono text-primary-600">₹{leg.estCost}</span>
                      </>
                    )}
                  </span>
                  {actions.map((a) => (
                    <a
                      key={a.label}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm gap-1.5 px-2 py-1"
                    >
                      {a.label}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}

              {/* Activity Card */}
              <div className="relative pl-14">
                {/* Timeline Node */}
                <div
                  className={`absolute left-0 top-1 w-3 h-3 rounded-full border-3 transition-all ${
                    isBooked
                      ? "bg-primary-500 border-primary-100"
                      : "bg-white border-neutral-300 hover:border-primary-400"
                  }`}
                  aria-hidden="true"
                >
                  <div className={`absolute inset-1 rounded-full ${isBooked ? "bg-white" : "bg-neutral-400"}`} />
                </div>

                <div
                  className={`card card-interactive p-5 transition-all ${
                    isBooked ? "border-primary-200 bg-primary-25/50" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    {/* Left: Info */}
                    <div className="flex-1 min-w-0">
                      {/* Header Row */}
                      <div className="flex flex-wrap items-center gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-900 bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl">
                          <Clock className="w-4 h-4 text-neutral-400" />
                          {act.time}
                        </span>
                        <span className={`badge ${typeConfig.bg} ${typeConfig.border} ${typeConfig.text}`}>
                          <TypeIcon className="w-3.5 h-3.5" />
                          {act.type}
                        </span>
                        {act.expectedCrowd && (
                          <span className="badge bg-neutral-100 border-neutral-200 text-neutral-600 gap-1">
                            <TrendingUp className="w-3 h-3" />
                            Crowd: {act.expectedCrowd}
                          </span>
                        )}
                      </div>

                      <h4 className="font-semibold text-neutral-900 text-lg mb-1.5 group-hover:text-primary-600 transition-colors">
                        {act.activity}
                      </h4>

                      <p className="text-sm text-neutral-500 flex items-center gap-1 mb-3">
                        <MapPin className="w-4 h-4" />
                        {act.location}
                      </p>

                      {/* Metadata */}
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-neutral-500">
                        {act.duration && (
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-neutral-400" />
                            <strong className="text-neutral-700">Duration:</strong> {formatDuration(act.duration)}
                          </span>
                        )}
                        {act.walkingDistanceMeters && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                            <strong className="text-neutral-700">Walk:</strong> {act.walkingDistanceMeters}m
                          </span>
                        )}
                        {act.weatherConstraint && (
                          <span className="badge bg-warning-50 border-warning-200 text-warning-700 gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {act.weatherConstraint}
                          </span>
                        )}
                        {act.openingHours && (
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-neutral-400" />
                            <strong className="text-neutral-700">Open:</strong> {act.openingHours}
                          </span>
                        )}
                      </div>

                      {act.warning && (
                        <div className="mt-3 p-3 bg-warning-50 border border-warning-200 rounded-xl flex items-start gap-2">
                          <AlertTriangle className="w-4.5 h-4.5 text-warning-500 shrink-0 mt-0.5" />
                          <span className="text-sm text-warning-700">{act.warning}</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Booking & Cost */}
                    <div className="flex sm:flex-col items-end justify-between w-full sm:w-auto sm:border-l sm:border-neutral-200 sm:pl-5 gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wide block mb-1">Cost / Ticket</span>
                        <span className="font-bold text-neutral-900 text-lg">
                          {act.cost > 0 ? `₹${act.cost.toLocaleString()}` : "Free"}
                        </span>
                      </div>

                      {isBookingAvailable && (
                        <button
                          onClick={() => onBookItem(act)}
                          disabled={isLoading}
                          className="btn btn-primary gap-2 w-full sm:w-auto"
                        >
                          {isLoading ? (
                            <>
                              <span className="w-4 h-4 border-2 border-white/40 border-t-transparent rounded-full animate-spin" />
                              Booking…
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-4 h-4" />
                              Book now
                            </>
                          )}
                        </button>
                      )}

                      {isBooked && (
                        <span className="badge badge-success gap-1.5 px-3 py-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Booked
                        </span>
                      )}

                      {act.bookingStatus === "not_required" && (
                        <span className="badge bg-neutral-100 border-neutral-200 text-neutral-600">
                          No ticket needed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}