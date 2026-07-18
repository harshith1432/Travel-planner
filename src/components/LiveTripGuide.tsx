/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  Compass,
  CloudSun,
  TrendingUp,
  Map,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  CheckCircle,
  Clock,
  ExternalLink,
} from "lucide-react";
import { LiveGuideAlert } from "../types";

interface LiveTripGuideProps {
  alerts: LiveGuideAlert[];
  currentStop: string;
  nextStop: string;
  onApplyAlert: (alertId: string) => void;
  applyAlertLoading: string | null;
}

export default function LiveTripGuide({
  alerts = [],
  currentStop = "Mysore Station",
  nextStop = "Bangalore Lalbagh",
  onApplyAlert,
  applyAlertLoading,
}: LiveTripGuideProps) {
  const weatherAlerts = alerts.filter((a) => a.type === "Weather");
  const trafficAlerts = alerts.filter((a) => a.type === "Traffic");

  return (
    <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[460px]">
      {/* Background radial overlay */}
      <div className="absolute top-0 right-0 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div>
        <div className="flex justify-between items-start border-b border-slate-800 pb-3 mb-4.5">
          <div className="flex items-center gap-2">
            <Compass className="w-5.5 h-5.5 text-emerald-400 animate-spin-slow" />
            <h4 className="text-sm font-extrabold uppercase tracking-widest text-white">Live Companion OS</h4>
          </div>
          <span className="text-[9px] font-mono bg-emerald-950 border border-emerald-900 text-emerald-400 px-2 py-0.5 rounded-md animate-pulse">
            GPS Signal Linked
          </span>
        </div>

        {/* GPS Speedometer & Mileposts HUD */}
        <div className="grid grid-cols-3 gap-3.5 mb-5 text-center">
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
            <span className="text-[8px] text-slate-500 uppercase font-mono block">GPS Speed</span>
            <span className="text-lg font-extrabold text-white mt-1 block">78 km/h</span>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 col-span-2 text-left px-4">
            <span className="text-[8px] text-slate-500 uppercase font-mono block">Current Node Transit</span>
            <span className="text-xs font-bold text-slate-300 mt-1.5 block truncate">
              {currentStop} ➜ {nextStop}
            </span>
          </div>
        </div>

        {/* Live Weather / Environmental HUD */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4.5 mb-5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <CloudSun className="w-9 h-9 text-amber-400" />
            <div>
              <h5 className="text-xs font-bold text-white">Bangalore District Weather</h5>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">Scattered afternoon rain showers possible</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xl font-extrabold text-slate-200">25°C</span>
            <span className="text-[8px] text-emerald-400 block font-mono">Humid: 62%</span>
          </div>
        </div>

        {/* Live Warnings and Rerouting Modules */}
        <div className="flex flex-col gap-3.5">
          <h5 className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Active Guide Intelligence</h5>

          {alerts.length === 0 ? (
            <div className="text-center py-6 bg-slate-950/40 border border-slate-800 rounded-2xl text-slate-500 text-xs font-medium">
              Scanning environmental signals... System clean.
            </div>
          ) : (
            alerts.map((alert) => {
              const isLoading = applyAlertLoading === alert.id;
              return (
                <div
                  key={alert.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    alert.isApplied
                      ? "bg-slate-950/40 border-slate-800 opacity-60"
                      : alert.severity === "Critical" || alert.severity === "Warning"
                      ? "bg-amber-950/40 border-amber-900/45 text-amber-200"
                      : "bg-slate-950/60 border-slate-800 text-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${alert.severity === "Warning" ? "text-amber-400" : "text-emerald-400"}`} />
                    <div className="flex-1">
                      <p className="text-xs font-medium leading-relaxed">{alert.message}</p>

                      {alert.suggestedAlternative && (
                        <div className="mt-3.5 pt-3 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Lightbulb className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            Alternative: {alert.suggestedAlternative.substring(0, 32)}...
                          </span>

                          {alert.isApplied ? (
                            <span className="text-[9px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-900/60 px-2 py-0.5 rounded flex items-center gap-1 self-start sm:self-auto">
                              <CheckCircle className="w-3 h-3" /> Implemented
                            </span>
                          ) : (
                            <button
                              onClick={() => onApplyAlert(alert.id)}
                              disabled={isLoading}
                              className="px-3 py-1 bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-[10px] flex items-center gap-1 cursor-pointer shadow-sm self-start sm:self-auto shrink-0 transition-colors"
                            >
                              {isLoading ? (
                                <span className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <>
                                  <RefreshCw className="w-3 h-3" />
                                  Optimize Route
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Speed Dial / Nav HUD footer */}
      <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          ETA: 2h 15m remaining
        </span>
        <span className="flex items-center gap-1">
          <Map className="w-3.5 h-3.5 text-slate-500" />
          Distance: 145 km total
        </span>
      </div>
    </div>
  );
}
