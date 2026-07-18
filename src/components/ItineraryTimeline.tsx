/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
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
} from "lucide-react";

interface ItineraryTimelineProps {
  dayByDay: any[];
  onBookItem: (activity: any) => void;
  bookingLoading: string | null; // ID of booking item loading
}

export default function ItineraryTimeline({
  dayByDay = [],
  onBookItem,
  bookingLoading,
}: ItineraryTimelineProps) {
  const [activeDayIndex, setActiveDayIndex] = useState(0);

  if (!dayByDay || dayByDay.length === 0) {
    return (
      <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center flex flex-col items-center justify-center h-[300px]">
        <Calendar className="w-12 h-12 text-slate-300 mb-3 animate-pulse" />
        <h4 className="text-lg font-bold text-slate-700">No Itinerary Active</h4>
        <p className="text-slate-400 text-sm max-w-sm mt-1">
          Tell Travel Saathi AI your starting point, destination, budget, and travel style to generate a custom trip.
        </p>
      </div>
    );
  }

  const activeDay = dayByDay[activeDayIndex] || dayByDay[0];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Food":
        return <Coffee className="w-4.5 h-4.5 text-orange-500" />;
      case "Transport":
        return <Train className="w-4.5 h-4.5 text-indigo-500" />;
      case "Shopping":
        return <ShoppingBag className="w-4.5 h-4.5 text-pink-500" />;
      case "Sightseeing":
        return <Camera className="w-4.5 h-4.5 text-emerald-500" />;
      default:
        return <Activity className="w-4.5 h-4.5 text-slate-500" />;
    }
  };

  const getTypeStyles = (type: string) => {
    switch (type) {
      case "Food":
        return "bg-orange-50 border-orange-100 text-orange-700";
      case "Transport":
        return "bg-indigo-50 border-indigo-100 text-indigo-700";
      case "Shopping":
        return "bg-pink-50 border-pink-100 text-pink-700";
      case "Sightseeing":
        return "bg-emerald-50 border-emerald-100 text-emerald-700";
      default:
        return "bg-slate-50 border-slate-100 text-slate-700";
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Day Selector Navigation */}
      {dayByDay.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {dayByDay.map((day, idx) => (
            <button
              key={day.dayNumber}
              onClick={() => setActiveDayIndex(idx)}
              className={`px-4.5 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                activeDayIndex === idx
                  ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
                  : "bg-white hover:bg-slate-50 text-slate-600 border border-slate-100"
              }`}
            >
              <Sparkles className={`w-4 h-4 ${activeDayIndex === idx ? "text-emerald-400" : "text-slate-400"}`} />
              Day {day.dayNumber}: {day.title.substring(0, 18)}...
            </button>
          ))}
        </div>
      )}

      {/* Main Day Header */}
      <div className="bg-white border border-slate-150/60 rounded-3xl p-5 shadow-sm">
        <div className="flex justify-between items-start gap-4">
          <div>
            <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-600 uppercase bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full">
              Day {activeDay.dayNumber} Schedule
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-2">{activeDay.title}</h3>
            <p className="text-slate-500 text-xs flex items-center gap-1.5 mt-1 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {activeDay.date}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block font-mono">Simulated Duration</span>
            <span className="text-sm font-bold text-slate-800 bg-slate-50 border border-slate-100 px-3 py-1 rounded-xl block mt-1">
              {activeDay.activities?.length || 0} Key Milestones
            </span>
          </div>
        </div>
      </div>

      {/* Vertical Timeline */}
      <div className="relative pl-6 border-l-2 border-slate-200/80 ml-4 flex flex-col gap-6">
        {activeDay.activities?.map((act: any, idx: number) => {
          const isBooked = act.bookingStatus === "booked";
          const isBookingAvailable = act.bookingStatus === "available";
          const isLoading = bookingLoading === act.id;

          return (
            <div key={act.id || idx} className="relative group/item">
              {/* Timeline indicator node */}
              <div
                className={`absolute -left-[37px] top-1 w-6.5 h-6.5 rounded-full border-4 flex items-center justify-center transition-all ${
                  isBooked
                    ? "bg-emerald-500 border-emerald-100"
                    : "bg-white border-slate-300 group-hover/item:border-slate-500"
                }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${isBooked ? "bg-white" : "bg-slate-400"}`} />
              </div>

              {/* Activity Card */}
              <div className="bg-white border border-slate-150/60 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  {/* Left: Info Block */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-xl">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {act.time}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getTypeStyles(act.type)}`}>
                        {act.type}
                      </span>
                      {act.expectedCrowd && (
                        <span className="text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <TrendingUp className="w-3 h-3 text-slate-400" />
                          Crowd: {act.expectedCrowd}
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-bold text-slate-900 mt-2.5 group-hover/item:text-slate-900 transition-colors">
                      {act.activity}
                    </h4>

                    <p className="text-slate-500 text-xs flex items-center gap-1 mt-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {act.location}
                    </p>

                    {/* Metadata: walk meters and weather warnings */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 pt-3 border-t border-slate-100 text-slate-500 text-xs">
                      {act.duration && (
                        <span>
                          <strong className="text-slate-700">Duration:</strong> {act.duration}
                        </span>
                      )}
                      {act.walkingDistanceMeters && (
                        <span>
                          <strong className="text-slate-700">Walk:</strong> {act.walkingDistanceMeters}m
                        </span>
                      )}
                      {act.weatherConstraint && (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-500" />
                          {act.weatherConstraint}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Booking Actions & Costs */}
                  <div className="flex md:flex-col items-end justify-between w-full md:w-auto md:border-l md:border-slate-100 md:pl-5 gap-3">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide block">Cost / Ticket</span>
                      <span className="text-base font-extrabold text-slate-900">
                        {act.cost > 0 ? `₹${act.cost}` : "Free Admission"}
                      </span>
                    </div>

                    {isBookingAvailable && (
                      <button
                        onClick={() => onBookItem(act)}
                        disabled={isLoading}
                        className="px-4.5 py-2 rounded-2xl bg-slate-900 hover:bg-emerald-500 hover:text-slate-950 disabled:bg-slate-200 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-sm"
                      >
                        {isLoading ? (
                          <>
                            <span className="w-3 h-3 border-2 border-slate-800 border-t-transparent rounded-full animate-spin" />
                            Booking...
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" />
                            Book Instantly
                          </>
                        )}
                      </button>
                    )}

                    {isBooked && (
                      <span className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Ticket Active
                      </span>
                    )}

                    {act.bookingStatus === "not_required" && (
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-xl">
                        No Ticket Needed
                      </span>
                    )}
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
