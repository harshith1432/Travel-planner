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
  Sun,
  CloudRain,
  Droplets,
  Wind,
  Navigation,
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
    <div className="card card-elevated p-6 flex flex-col min-h-[460px] bg-gradient-to-br from-neutral-50 to-neutral-100">
      <div className="flex-1">
        {/* Header */}
        <div className="flex justify-between items-start mb-5 pb-4 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <Compass className="w-5.5 h-5.5 text-primary-600 animate-spin-slow" />
            </div>
            <div>
              <h4 className="font-display font-semibold text-neutral-900">Live Guide</h4>
              <span className="badge badge-primary text-xs animate-pulse">GPS Active</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-neutral-900">25°C</p>
            <p className="text-xs text-neutral-500">Partly Cloudy · 62% Humidity</p>
          </div>
        </div>

        {/* Current Leg HUD */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div className="card p-4 text-center">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">Current Leg</span>
            <p className="font-semibold text-neutral-900 truncate">{currentStop}</p>
          </div>
          <div className="card p-4 text-center sm:col-span-2">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-1">Next Stop</span>
            <div className="flex items-center justify-center gap-2">
              <Navigation className="w-4 h-4 text-primary-500" />
              <span className="font-semibold text-neutral-900 truncate">{nextStop}</span>
            </div>
          </div>
        </div>

        {/* Weather Card */}
        <div className="card p-4 mb-5 bg-gradient-to-r from-primary-50 to-primary-100 border-primary-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/80 flex items-center justify-center shadow-sm">
                <Sun className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <h5 className="font-semibold text-neutral-900">Weather at Destination</h5>
                <p className="text-sm text-neutral-600">Partly cloudy · Light breeze · Good visibility</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-medium text-neutral-900">62%</span>
                </span>
                <span className="flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-medium text-neutral-900">8 km/h</span>
                </span>
              </div>
              <p className="text-2xl font-extrabold text-neutral-900 mt-1">25°</p>
            </div>
          </div>
        </div>

        {/* Alerts Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h5 className="font-semibold text-neutral-900">Active Intelligence</h5>
            <span className="badge bg-neutral-100 border-neutral-200 text-neutral-600">
              {alerts.length} alert{alerts.length !== 1 ? "s" : ""}
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="card p-6 text-center border-2 border-dashed border-neutral-200">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-6 h-6 text-primary-500" />
              </div>
              <p className="font-medium text-neutral-900">All systems clear</p>
              <p className="text-sm text-neutral-500 mt-1">No weather, traffic, or routing issues detected</p>
            </div>
          ) : (
            <div className="space-y-3" role="list" aria-label="Travel alerts">
              {alerts.map((alert) => {
                const isLoading = applyAlertLoading === alert.id;
                const isCritical = alert.severity === "Critical" || alert.severity === "Warning";

                return (
                  <div
                    key={alert.id}
                    className={`card p-4 transition-all relative overflow-hidden ${
                      alert.isApplied
                        ? "bg-neutral-50 border-neutral-200 opacity-60"
                        : isCritical
                        ? "bg-warning-50 border-warning-200"
                        : "bg-info-50 border-info-200"
                    }`}
                    role="listitem"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isCritical ? "bg-warning-100 text-warning-600" : "bg-info-100 text-info-600"
                      }`}>
                        <AlertTriangle className="w-4.5 h-4.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-neutral-900 leading-relaxed flex-1">
                            {alert.message}
                          </p>
                          <span className={`badge ${isCritical ? "bg-warning-100 border-warning-200 text-warning-700" : "bg-info-100 border-info-200 text-info-700"} shrink-0`}>
                            {alert.type}
                          </span>
                        </div>

                        {alert.suggestedAlternative && (
                          <div className="mt-3 pt-3 border-t border-neutral-200">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div className="flex items-center gap-2 text-sm text-neutral-600">
                                <Lightbulb className="w-4 h-4 text-primary-500 shrink-0" />
                                <span className="truncate">Alternative: {alert.suggestedAlternative}</span>
                              </div>
                              {alert.isApplied ? (
                                <span className="badge badge-success gap-1.5 shrink-0">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  Applied
                                </span>
                              ) : (
                                <button
                                  onClick={() => onApplyAlert(alert.id)}
                                  disabled={isLoading}
                                  className="btn btn-primary btn-sm gap-1.5 shrink-0"
                                >
                                  {isLoading ? (
                                    <>
                                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-transparent rounded-full animate-spin" />
                                      Applying…
                                    </>
                                  ) : (
                                    <>
                                      <RefreshCw className="w-3.5 h-3.5" />
                                      Apply Fix
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer HUD */}
      <div className="mt-5 pt-4 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-neutral-500">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" />
          <span>ETA: 2h 15m remaining</span>
        </div>
        <div className="flex items-center gap-2">
          <Map className="w-4 h-4" />
          <span>Distance: 145 km total</span>
        </div>
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4" />
          <span>Speed: ~78 km/h</span>
        </div>
      </div>
    </div>
  );
}