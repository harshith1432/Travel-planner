/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Phone,
  MapPin,
  Share2,
  AlertOctagon,
  CheckCircle,
  Radio,
  LifeBuoy,
  PhoneCall,
  Flame,
} from "lucide-react";
import { SafetyContact } from "../types";

interface SafetySOSPanelProps {
  isSOSActive: boolean;
  liveLocationShared: boolean;
  contacts: SafetyContact[];
  nearestSafeZone: string;
  onToggleSOS: (active: boolean) => void;
  onToggleLocationShare: (share: boolean) => void;
}

export default function SafetySOSPanel({
  isSOSActive,
  liveLocationShared,
  contacts = [],
  nearestSafeZone = "",
  onToggleSOS,
  onToggleLocationShare,
}: SafetySOSPanelProps) {
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<" SOS" | "Contacts" | "Zones">(" SOS");

  useEffect(() => {
    let interval: any;
    if (countdown !== null && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((c) => (c !== null ? c - 1 : null));
      }, 1000);
    } else if (countdown === 0) {
      onToggleSOS(true);
      setCountdown(null);
    }
    return () => clearInterval(interval);
  }, [countdown]);

  const triggerSOSCountdown = () => {
    if (isSOSActive) {
      onToggleSOS(false);
    } else {
      setCountdown(5);
    }
  };

  const cancelSOSCountdown = () => {
    setCountdown(null);
  };

  return (
    <div className="bg-white border border-slate-150/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between min-h-[460px]">
      <div>
        <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5.5 h-5.5 text-red-600 animate-pulse" />
            <h4 className="text-base font-extrabold text-secondary-800">Safety & SOS Agent</h4>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-150 p-1 rounded-xl">
            {([" SOS", "Contacts", "Zones"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                  activeTab === tab
                    ? "bg-secondary-800 text-white shadow-sm"
                    : "text-slate-600 hover:text-secondary-800"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {activeTab === " SOS" && (
          <div className="text-center py-4">
            {countdown !== null ? (
              <div className="flex flex-col items-center justify-center animate-pulse">
                <div className="w-28 h-28 bg-red-100 border border-red-300 rounded-full flex flex-col items-center justify-center text-red-600 mb-4 shadow-inner">
                  <span className="text-4xl font-extrabold font-mono">{countdown}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">Countdown</span>
                </div>
                <h5 className="text-sm font-bold text-secondary-700">Triggering SOS Emergency Services</h5>
                <p className="text-[10px] text-slate-400 mt-0.5">Broadcasting real-time coordinates in {countdown}s</p>
                <button
                  onClick={cancelSOSCountdown}
                  className="mt-4 px-5 py-2 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs cursor-pointer"
                >
                  Cancel Trigger
                </button>
              </div>
            ) : isSOSActive ? (
              <div className="flex flex-col items-center justify-center">
                <div className="w-28 h-28 bg-red-600 border-4 border-red-200 rounded-full flex items-center justify-center text-white mb-4 shadow-lg animate-pulse relative">
                  <Radio className="w-12 h-12" />
                  <span className="absolute inset-0 rounded-full bg-red-600 opacity-20 animate-ping" />
                </div>
                <h5 className="text-sm font-bold text-red-600 uppercase tracking-widest">SOS ACTIVE & BROADCASTING</h5>
                <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed font-medium">
                  State police terminal and emergency response channels have locked your GPS. Location is shared.
                </p>

                <div className="mt-5 flex gap-2.5">
                  <a
                    href="tel:112"
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl text-xs flex items-center gap-1.5 shadow-md shadow-red-200"
                  >
                    <PhoneCall className="w-4 h-4" /> Call 112
                  </a>
                  <button
                    onClick={() => onToggleSOS(false)}
                    className="px-4 py-2 bg-secondary-800 hover:bg-secondary-700 text-white font-bold rounded-2xl text-xs cursor-pointer"
                  >
                    Deactivate SOS
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <button
                  onClick={triggerSOSCountdown}
                  className="w-28 h-28 bg-rose-50 border border-rose-100 rounded-full flex flex-col items-center justify-center text-rose-600 mb-4 hover:scale-105 transition-transform cursor-pointer shadow-sm group"
                >
                  <AlertOctagon className="w-10 h-10 group-hover:animate-bounce" />
                  <span className="text-[10px] font-bold uppercase tracking-wider mt-1">SOS Panic</span>
                </button>
                <h5 className="text-sm font-bold text-secondary-700">Trigger Emergency SOS</h5>
                <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
                  Hold down or click to trigger local safety agencies, women's cell outposts, and medical hotlines.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "Contacts" && (
          <div className="flex flex-col gap-2.5 max-h-[250px] overflow-y-auto pr-1">
            {contacts.map((contact, idx) => (
              <div
                key={idx}
                className="bg-slate-50 border border-slate-100 rounded-2xl p-3 flex justify-between items-center"
              >
                <div>
                  <span className="text-[8px] font-bold bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-mono uppercase">
                    {contact.type}
                  </span>
                  <h5 className="text-xs font-bold text-secondary-700 mt-1">{contact.name}</h5>
                  <p className="text-[9px] text-slate-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {contact.address.substring(0, 32)}... • {contact.distance}
                  </p>
                </div>
                <a
                  href={`tel:${contact.phone}`}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-150 flex items-center justify-center hover:bg-slate-100 text-slate-600 shrink-0 shadow-sm"
                >
                  <Phone className="w-3.5 h-3.5 text-primary-600" />
                </a>
              </div>
            ))}
          </div>
        )}

        {activeTab === "Zones" && (
          <div className="bg-secondary-900 text-slate-200 border border-secondary-700 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-4.5 h-4.5 text-primary-400" />
              <h5 className="text-xs font-bold text-white uppercase tracking-wider">CCTV Guarded Safe Node</h5>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              Nearest verified secure safe zone point:
              <strong className="text-white block mt-1">{nearestSafeZone}</strong>
            </p>
            <div className="text-[10px] text-slate-400 leading-relaxed pt-2.5 border-t border-secondary-800">
              *Safe zones are 24/7 CCTV guarded police kiosks equipped with automatic emergency call terminals.
            </div>
          </div>
        )}
      </div>

      {/* Footer Location share settings */}
      <div className="mt-5 pt-4.5 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-slate-400" />
          <div>
            <h5 className="text-xs font-bold text-secondary-700">Broadcast Coordinates</h5>
            <p className="text-[9px] text-slate-400 font-mono">Secured 256-bit location sharing</p>
          </div>
        </div>

        <button
          onClick={() => onToggleLocationShare(!liveLocationShared)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            liveLocationShared ? "bg-primary-500" : "bg-slate-200"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
              liveLocationShared ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
