/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { MapPin, Navigation, Shield, Users, Radio, Compass, RefreshCw } from "lucide-react";

interface MapVisualizerProps {
  currentLocation: string;
  destination: string;
  dayByDay: any[];
  safetyContacts: any[];
  companions: any[];
  sosActive: boolean;
}

export default function MapVisualizer({
  currentLocation,
  destination,
  dayByDay = [],
  safetyContacts = [],
  companions = [],
  sosActive,
}: MapVisualizerProps) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeLayer, setActiveLayer] = useState<"route" | "safety" | "companions">("route");
  const [selectedPin, setSelectedPin] = useState<string | null>(null);

  // Derive coordinate offsets dynamically based on the active plan itinerary activities
  const stops: any[] = [];
  stops.push({ name: currentLocation, x: 80, y: 320, type: "start", desc: `Origin Terminal: ${currentLocation}` });

  const seenLocations = new Set<string>();
  let index = 1;
  const allActivities = (dayByDay || []).flatMap(day => day.activities || []);
  const locationsOnly = allActivities.filter((act: any) => act.type !== "Transport");

  locationsOnly.forEach((act: any) => {
    const locName = act.location || act.activity;
    if (!seenLocations.has(locName)) {
      seenLocations.add(locName);
      const totalLocs = locationsOnly.length || 1;
      const ratio = index / (totalLocs + 1);
      const x = 80 + ratio * 320;
      const y = 320 - ratio * 240;
      stops.push({
        name: locName,
        x: Math.floor(x),
        y: Math.floor(y),
        type: "landmark",
        desc: act.activity
      });
      index++;
    }
  });

  stops.push({ name: destination, x: 440, y: 50, type: "destination", desc: `Ultimate Destination Hub: ${destination}` });

  // Companion pins positioned close to Ramanagara/Maddur
  const companionPins = [
    { name: "Aarav Sharma", x: 370, y: 105, avatar: companions[0]?.avatar, id: "comp-1" },
    { name: "Priya Nair", x: 250, y: 175, avatar: companions[1]?.avatar, id: "comp-2" },
  ];

  // Safety pins
  const safetyPins = [
    { name: "Victoria Hospital", x: 420, y: 70, type: "hospital" },
    { name: "Majestic Police Station", x: 430, y: 40, type: "police" },
  ];

  return (
    <div className="relative bg-secondary-800 border border-secondary-700 rounded-3xl overflow-hidden h-[440px] shadow-xl group">
      {/* HUD Header */}
      <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center pointer-events-none">
        <div className="bg-secondary-900/90 border border-secondary-700 rounded-2xl px-3.5 py-2 flex items-center gap-2.5 shadow-lg pointer-events-auto backdrop-blur-md">
          <Compass className="w-5 h-5 text-primary-400 animate-spin-slow" />
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Tactical GPS Radar</h4>
            <p className="text-[10px] text-slate-400 font-mono">
              {currentLocation} ➜ {destination}
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 pointer-events-auto">
          {(["route", "safety", "companions"] as const).map((layer) => (
            <button
              key={layer}
              onClick={() => setActiveLayer(layer)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                activeLayer === layer
                  ? "bg-primary-500 text-secondary-900 shadow-md shadow-primary-500/20"
                  : "bg-secondary-900/80 hover:bg-secondary-700 text-slate-300 border border-secondary-700"
              }`}
            >
              {layer.charAt(0).toUpperCase() + layer.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Vector Canvas/SVG Map */}
      <div className="w-full h-full bg-secondary-900 relative overflow-hidden flex items-center justify-center">
        {/* Radar concentric circular grid */}
        <div className="absolute w-[500px] h-[500px] border border-secondary-800/40 rounded-full pointer-events-none" />
        <div className="absolute w-[350px] h-[350px] border border-secondary-800/30 rounded-full pointer-events-none" />
        <div className="absolute w-[200px] h-[200px] border border-secondary-800/20 rounded-full pointer-events-none" />

        {/* SOS active radar pulse */}
        {sosActive && (
          <div className="absolute left-[440px] top-[50px] -translate-x-[390px] translate-y-[220px] pointer-events-none">
            <span className="absolute inline-flex h-40 w-40 rounded-full bg-rose-500 opacity-20 animate-ping" />
            <span className="absolute inline-flex h-20 w-20 rounded-full bg-rose-500 opacity-30 animate-pulse" />
          </div>
        )}

        <svg
          viewBox="0 0 500 400"
          className="w-full h-full transition-transform duration-300"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          {/* Custom path shadow */}
          <path
            d="M 80 320 Q 200 200 320 120 T 440 50"
            fill="none"
            stroke="#022c22"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Core Route Line */}
          <path
            d="M 80 320 Q 200 200 320 120 T 440 50"
            fill="none"
            stroke="#10b981"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="6 4"
            className="animate-pulse"
          />

          {/* Active Layers and Pins */}
          {stops.map((stop) => (
            <g
              key={stop.name}
              className="cursor-pointer group/pin"
              onClick={() => setSelectedPin(stop.name)}
            >
              {/* Highlight Ring */}
              <circle
                cx={stop.x}
                cy={stop.y}
                r={selectedPin === stop.name ? "14" : "8"}
                fill={stop.type === "start" || stop.type === "destination" ? "rgba(16, 185, 129, 0.2)" : "rgba(51, 65, 85, 0.3)"}
                className="transition-all"
              />
              <circle
                cx={stop.x}
                cy={stop.y}
                r={stop.type === "start" || stop.type === "destination" ? "6" : "4"}
                fill={stop.type === "start" ? "#34d399" : stop.type === "destination" ? "#10b981" : "#94a3b8"}
              />
            </g>
          ))}

          {/* Companion Layer */}
          {activeLayer === "companions" &&
            companionPins.map((comp) => (
              <g
                key={comp.id}
                className="cursor-pointer"
                onClick={() => setSelectedPin(comp.name)}
              >
                {/* Connector dotted line to main route */}
                <line x1={comp.x} y1={comp.y} x2={comp.x + 10} y2={comp.y - 5} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx={comp.x} cy={comp.y} r="15" fill="#38bdf8" opacity="0.3" className="animate-ping" />
                <circle cx={comp.x} cy={comp.y} r="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                {comp.avatar ? (
                  <image
                    href={comp.avatar}
                    x={comp.x - 9}
                    y={comp.y - 9}
                    height="18"
                    width="18"
                    clipPath="circle(9px at 9px 9px)"
                  />
                ) : (
                  <circle cx={comp.x} cy={comp.y} r="8" fill="#38bdf8" />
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
              >
                <circle cx={safe.x} cy={safe.y} r="14" fill={safe.type === "hospital" ? "rgba(239, 68, 68, 0.15)" : "rgba(59, 130, 246, 0.15)"} />
                <circle cx={safe.x} cy={safe.y} r="8" fill={safe.type === "hospital" ? "#ef4444" : "#3b82f6"} />
              </g>
            ))}
        </svg>

        {/* Selected Pin HUD Card */}
        {selectedPin && (
          <div className="absolute bottom-4 left-4 right-4 bg-secondary-900/95 border border-secondary-700 rounded-2xl p-3 shadow-2xl flex items-center justify-between">
            <div>
              <span className="text-[9px] font-mono uppercase bg-secondary-800 border border-secondary-700 px-2 py-0.5 rounded-md text-primary-400">
                Radar Lock
              </span>
              <h5 className="text-sm font-semibold text-white mt-1">{selectedPin}</h5>
              <p className="text-xs text-slate-400">
                {stops.find((s) => s.name === selectedPin)?.desc ||
                  companionPins.find((c) => c.name === selectedPin)?.name + " is tracking nearby" ||
                  "Verified emergency medical/police outpost"}
              </p>
            </div>
            <button
              onClick={() => setSelectedPin(null)}
              className="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded-lg bg-secondary-800 hover:bg-slate-850"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SOS Alert Overlays */}
        {sosActive && (
          <div className="absolute inset-0 bg-rose-950/25 border-2 border-rose-600/80 pointer-events-none flex items-center justify-center">
            <div className="bg-rose-900/90 border border-rose-500 rounded-2xl px-4 py-2.5 flex items-center gap-3 animate-bounce shadow-xl">
              <Radio className="w-5 h-5 text-white animate-pulse" />
              <div className="text-left">
                <p className="text-[10px] uppercase font-mono tracking-widest text-rose-200">SOS Signal Live</p>
                <p className="text-xs font-bold text-white">Emergency coordinates broadcasting</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mini Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 z-10">
        <button
          onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 2))}
          className="w-8 h-8 rounded-xl bg-secondary-900/90 border border-secondary-700 text-white flex items-center justify-center hover:bg-secondary-700 text-lg cursor-pointer font-bold"
        >
          +
        </button>
        <button
          onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.8))}
          className="w-8 h-8 rounded-xl bg-secondary-900/90 border border-secondary-700 text-white flex items-center justify-center hover:bg-secondary-700 text-lg cursor-pointer font-bold"
        >
          −
        </button>
      </div>
    </div>
  );
}
