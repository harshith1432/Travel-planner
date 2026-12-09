import React, { useState, useMemo } from "react";
import { MapPin, Navigation, Shield, Users, Radio, Compass, RefreshCw, BedDouble, ZoomIn, ZoomOut, Layers, X } from "lucide-react";

interface HotelPin {
  hotelName: string;
  pricePerNight: number;
  lat?: number;
  lon?: number;
}

interface MapVisualizerProps {
  currentLocation: string;
  destination: string;
  dayByDay: any[];
  safetyContacts: any[];
  companions: any[];
  sosActive: boolean;
  hotel?: HotelPin | null;
  userLocation?: { lat: number; lon: number } | null;
}

const VIEW_X0 = 60;
const VIEW_X1 = 460;
const VIEW_Y0 = 40;
const VIEW_Y1 = 360;

export default function MapVisualizer({
  currentLocation,
  destination,
  dayByDay = [],
  safetyContacts = [],
  companions = [],
  sosActive,
  hotel = null,
  userLocation = null,
}: MapVisualizerProps) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeLayer, setActiveLayer] = useState<"route" | "safety" | "companions">("route");
  const [selectedPin, setSelectedPin] = useState<string | null>(null);

  const allActivities = useMemo(() =>
    (dayByDay || []).flatMap((day) => day.activities || [])
  , [dayByDay]);

  const locationsOnly = useMemo(() =>
    allActivities.filter((act: any) => act.type !== "Transport")
  , [allActivities]);

  const realPoints = useMemo(() =>
    locationsOnly.filter((act: any) => act.lat != null && act.lon != null)
  , [locationsOnly]);

  const stops = useMemo(() => {
    const result: any[] = [];

    if (realPoints.length >= 2) {
      const lats = realPoints.map((a: any) => a.lat);
      const lons = realPoints.map((a: any) => a.lon);
      if (hotel?.lat != null) lats.push(hotel.lat);
      if (hotel?.lon != null) lons.push(hotel.lon);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLon = Math.min(...lons);
      const maxLon = Math.max(...lons);
      const latRange = maxLat - minLat || 0.01;
      const lonRange = maxLon - minLon || 0.01;

      const project = (lat: number, lon: number) => ({
        x: Math.round(VIEW_X0 + ((lon - minLon) / lonRange) * (VIEW_X1 - VIEW_X0)),
        y: Math.round(VIEW_Y1 - ((lat - minLat) / latRange) * (VIEW_Y1 - VIEW_Y0)),
      });

      const seenLocations = new Set<string>();
      realPoints.forEach((act: any, i: number) => {
        const locName = act.location || act.activity;
        if (seenLocations.has(locName)) return;
        seenLocations.add(locName);
        const { x, y } = project(act.lat, act.lon);
        const type = i === 0 ? "start" : i === realPoints.length - 1 ? "destination" : "landmark";
        result.push({ name: locName, x, y, type, desc: act.activity });
      });

      if (hotel?.lat != null && hotel?.lon != null) {
        const { x, y } = project(hotel.lat, hotel.lon);
        result.push({ name: hotel.hotelName, x, y, type: "hotel", desc: `₹${hotel.pricePerNight}/night` });
      }

      if (userLocation) {
        const { x, y } = project(userLocation.lat, userLocation.lon);
        result.push({ name: "Your Location", x, y, type: "user", desc: "Live GPS position" });
      }
    } else {
      // Synthetic fallback
      result.push({ name: currentLocation, x: 80, y: 320, type: "start", desc: `Origin: ${currentLocation}` });
      const seenLocations = new Set<string>();
      let index = 1;
      locationsOnly.forEach((act: any) => {
        const locName = act.location || act.activity;
        if (!seenLocations.has(locName)) {
          seenLocations.add(locName);
          const totalLocs = locationsOnly.length || 1;
          const ratio = index / (totalLocs + 1);
          result.push({ name: locName, x: Math.floor(80 + ratio * 320), y: Math.floor(320 - ratio * 240), type: "landmark", desc: act.activity });
          index++;
        }
      });
      result.push({ name: destination, x: 440, y: 50, type: "destination", desc: `Destination: ${destination}` });
    }

    return result;
  }, [realPoints, locationsOnly, hotel, userLocation, currentLocation, destination]);

  const routePath = useMemo(() =>
    stops.length
      ? `M ${stops.map((s) => `${s.x} ${s.y}`).join(" L ")}`
      : "M 80 320 Q 200 200 320 120 T 440 50"
  , [stops]);

  const companionPins = useMemo(() => [
    { name: "Aarav Sharma", x: 370, y: 105, avatar: companions[0]?.avatar, id: "comp-1" },
    { name: "Priya Nair", x: 250, y: 175, avatar: companions[1]?.avatar, id: "comp-2" },
  ], [companions]);

  const safetyPins = useMemo(() => [
    { name: "Victoria Hospital", x: 420, y: 70, type: "hospital" as const },
    { name: "Majestic Police Station", x: 430, y: 40, type: "police" as const },
  ], []);

  const getPinColor = (type: string) => {
    switch (type) {
      case "hotel": return "#fbbf24";
      case "user": return "#38bdf8";
      case "start": return "#34d399";
      case "destination": return "#10b981";
      default: return "#94a3b8";
    }
  };

  const getPinGlow = (type: string) => {
    switch (type) {
      case "hotel": return "rgba(251, 191, 36, 0.2)";
      case "user": return "rgba(56, 189, 248, 0.25)";
      case "start":
      case "destination": return "rgba(16, 185, 129, 0.2)";
      default: return "rgba(51, 65, 85, 0.3)";
    }
  };

  return (
    <div className="card card-elevated relative overflow-hidden" style={{ minHeight: "440px" }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Compass className="w-5 h-5 text-primary-600 animate-spin-slow" />
          </div>
          <div>
            <h4 className="font-display font-semibold text-neutral-900">Route Map</h4>
            <p className="text-sm text-neutral-500 font-mono">{currentLocation} → {destination}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Layer Tabs */}
          <div className="flex gap-1 bg-neutral-100 rounded-xl p-1" role="tablist">
            {(["route", "safety", "companions"] as const).map((layer) => (
              <button
                key={layer}
                onClick={() => setActiveLayer(layer)}
                role="tab"
                aria-selected={activeLayer === layer}
                className={`btn btn-sm gap-1.5 px-3 py-1.5 transition-all ${
                  activeLayer === layer ? "btn-primary" : "btn-ghost text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {layer.charAt(0).toUpperCase() + layer.slice(1)}
              </button>
            ))}
          </div>

          {/* Zoom Controls */}
          <div className="flex gap-1 bg-neutral-100 rounded-xl p-1">
            <button
              onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 2))}
              className="btn btn-ghost btn-sm p-2 rounded-lg"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.8))}
              className="btn btn-ghost btn-sm p-2 rounded-lg"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoomLevel(1)}
              className="btn btn-ghost btn-sm p-2 rounded-lg"
              aria-label="Reset zoom"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative bg-neutral-100 rounded-2xl overflow-hidden" style={{ minHeight: "400px" }}>
        {/* Grid Background */}
        <div className="absolute inset-0" aria-hidden="true">
          <svg viewBox="0 0 500 400" className="w-full h-full" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--color-neutral-200)" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* SOS Pulse */}
        {sosActive && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div className="w-64 h-64 rounded-full bg-danger-500/10 animate-ping" />
            <div className="absolute inset-0 w-32 h-32 rounded-full bg-danger-500/20 animate-ping" style={{ animationDelay: "500ms" }} />
          </div>
        )}

        {/* Map SVG */}
        <svg
          viewBox="0 0 500 400"
          className="w-full h-full transition-transform duration-300"
          style={{ transform: `scale(${zoomLevel})`, transformOrigin: "center center" }}
          role="img"
          aria-label={`Route map from ${currentLocation} to ${destination}`}
        >
          {/* Route Path Shadow */}
          <path
            d={routePath}
            fill="none"
            stroke="var(--color-neutral-300)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
          />

          {/* Route Path */}
          <path
            d={routePath}
            fill="none"
            stroke="var(--color-primary-500)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 4"
            className="animate-pulse"
          />

          {/* Route Stops */}
          {stops.map((stop) => (
            <g
              key={stop.name}
              className="cursor-pointer group/pin"
              onClick={() => setSelectedPin(stop.name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPin(stop.name); }}
              aria-label={`${stop.name}, ${stop.type}`}
            >
              {/* Glow Ring */}
              <circle
                cx={stop.x}
                cy={stop.y}
                r={selectedPin === stop.name ? 16 : stop.type === "hotel" || stop.type === "user" ? 12 : 10}
                fill={selectedPin === stop.name ? "var(--color-primary-500)" : getPinGlow(stop.type)}
                className="transition-all duration-200"
              />
              {stop.type === "user" && (
                <circle
                  cx={stop.x}
                  cy={stop.y}
                  r="18"
                  fill="var(--color-info-500)"
                  className="animate-ping opacity-30"
                />
              )}
              {/* Pin Core */}
              <circle
                cx={stop.x}
                cy={stop.y}
                r={stop.type === "hotel" || stop.type === "user" ? 7 : stop.type === "start" || stop.type === "destination" ? 7 : 5}
                fill={getPinColor(stop.type)}
                className="transition-all duration-200 group-hover/pin:scale-125"
              />
              {/* Selected Ring */}
              {selectedPin === stop.name && (
                <circle
                  cx={stop.x}
                  cy={stop.y}
                  r="20"
                  fill="none"
                  stroke="var(--color-primary-500)"
                  strokeWidth="2"
                  className="animate-ping"
                />
              )}
            </g>
          ))}

          {/* Companion Layer */}
          {activeLayer === "companions" &&
            companionPins.map((comp) => (
              <g
                key={comp.id}
                className="cursor-pointer"
                onClick={() => setSelectedPin(comp.name)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPin(comp.name); }}
                aria-label={`${comp.name}, travel companion`}
              >
                <circle cx={comp.x} cy={comp.y} r="18" fill="var(--color-info-500)" opacity="0.15" className="animate-ping" />
                <circle cx={comp.x} cy={comp.y} r="13" fill="var(--color-neutral-900)" stroke="var(--color-info-500)" strokeWidth="2" />
                {comp.avatar ? (
                  <image
                    href={comp.avatar}
                    x={comp.x - 10}
                    y={comp.y - 10}
                    height="20"
                    width="20"
                    clipPath="circle(10px at 10px 10px)"
                  />
                ) : (
                  <circle cx={comp.x} cy={comp.y} r="9" fill="var(--color-info-500)" />
                )}
              </g>
            ))}

          {/* Safety Layer */}
          {activeLayer === "safety" &&
            safetyPins.map((safe) => (
              <g
                key={safe.name}
                className="cursor-pointer"
                onClick={() => setSelectedPin(safe.name)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedPin(safe.name); }}
                aria-label={`${safe.name}, ${safe.type}`}
              >
                <circle
                  cx={safe.x}
                  cy={safe.y}
                  r="16"
                  fill={safe.type === "hospital" ? "rgba(239, 68, 68, 0.15)" : "rgba(59, 130, 246, 0.15)"}
                />
                <circle
                  cx={safe.x}
                  cy={safe.y}
                  r="9"
                  fill={safe.type === "hospital" ? "var(--color-danger-500)" : "var(--color-info-500)"}
                />
                {safe.type === "hospital" && (
                  <>
                    <line x1={safe.x} y1={safe.y - 6} x2={safe.x} y2={safe.y + 6} stroke="var(--color-danger-500)" strokeWidth="2" strokeLinecap="round" />
                    <line x1={safe.x - 6} y1={safe.y} x2={safe.x + 6} y2={safe.y} stroke="var(--color-danger-500)" strokeWidth="2" strokeLinecap="round" />
                  </>
                )}
                {safe.type === "police" && (
                  <circle cx={safe.x} cy={safe.y} r="5" fill="white" />
                )}
              </g>
            ))}
        </svg>

        {/* Selected Pin Info Card */}
        {selectedPin && (
          <div className="absolute bottom-4 left-4 right-4 pointer-events-auto animate-in">
            <div className="card p-4 flex items-center justify-between gap-4 max-w-md mx-auto">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                  <Radio className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <span className="badge badge-primary text-xs">Radar Lock</span>
                  <h5 className="font-semibold text-neutral-900 mt-1">{selectedPin}</h5>
                  <p className="text-sm text-neutral-500">
                    {stops.find((s) => s.name === selectedPin)?.desc ||
                      companionPins.find((c) => c.name === selectedPin)?.name + " is tracking nearby" ||
                      "Verified emergency medical/police outpost"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPin(null)}
                className="btn btn-ghost btn-sm p-2 rounded-lg"
                aria-label="Dismiss info"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* SOS Alert Overlay */}
        {sosActive && (
          <div className="absolute inset-0 bg-danger-950/30 border-2 border-danger-500/50 flex items-center justify-center pointer-events-none animate-in">
            <div className="bg-danger-900 border border-danger-500 rounded-2xl px-5 py-3 flex items-center gap-3 animate-pulse shadow-xl">
              <Radio className="w-6 h-6 text-white animate-pulse" />
              <div className="text-left">
                <p className="text-[10px] uppercase font-mono tracking-widest text-danger-200">SOS Signal Live</p>
                <p className="text-sm font-bold text-white">Emergency coordinates broadcasting</p>
              </div>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-4 left-4 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-sm border border-neutral-200 rounded-xl p-3 shadow-lg flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-primary-500" />
              <span className="text-neutral-600">Route</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-primary-500" />
              <span className="text-neutral-600">Start/End</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-neutral-600">Hotel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-info-500" />
              <span className="text-neutral-600">Companions</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-danger-500" />
              <span className="text-neutral-600">Hospital</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-info-500" />
              <span className="text-neutral-600">Police</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}