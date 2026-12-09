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
  AlertTriangle,
  CheckCircle2,
  X,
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
  const [activeTab, setActiveTab] = useState<"sos" | "contacts" | "zones">("sos");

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
  }, [countdown, onToggleSOS]);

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

  const tabs = [
    { id: "sos", label: "SOS", icon: AlertTriangle },
    { id: "contacts", label: "Contacts", icon: Phone },
    { id: "zones", label: "Safe Zones", icon: LifeBuoy },
  ];

  return (
    <div className="card card-elevated p-6 flex flex-col min-h-[480px]">
      <div className="flex-1">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-danger-50 flex items-center justify-center">
              <ShieldAlert className="w-5.5 h-5.5 text-danger-600" />
            </div>
            <h4 className="font-display font-semibold text-neutral-900">Safety & SOS</h4>
          </div>

          <div className="flex gap-1 bg-neutral-100 rounded-xl p-1" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`btn btn-sm gap-1.5 px-3 py-1.5 transition-all ${
                  activeTab === tab.id ? "btn-primary" : "btn-ghost text-neutral-600 hover:text-neutral-900"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* SOS Tab */}
        {activeTab === "sos" && (
          <div className="flex flex-col items-center justify-center py-4" role="tabpanel">
            {countdown !== null ? (
              <div className="w-full max-w-md text-center animate-pulse">
                <div className="relative mx-auto mb-6">
                  <div className="w-32 h-32 bg-danger-100 border border-danger-200 rounded-full flex flex-col items-center justify-center text-danger-600 shadow-inner">
                    <span className="text-5xl font-extrabold font-mono">{countdown}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider mt-1">Countdown</span>
                  </div>
                  <div className="absolute inset-0 rounded-full border-4 border-danger-200 animate-ping" />
                </div>
                <h5 className="font-semibold text-neutral-900 mb-1">Triggering SOS Emergency Services</h5>
                <p className="text-sm text-neutral-500 mb-4">Broadcasting real-time coordinates in {countdown}s</p>
                <button
                  onClick={cancelSOSCountdown}
                  className="btn btn-secondary"
                >
                  <X className="w-4 h-4" />
                  Cancel Trigger
                </button>
              </div>
            ) : isSOSActive ? (
              <div className="w-full max-w-md text-center">
                <div className="relative mx-auto mb-6">
                  <div className="w-32 h-32 bg-danger-500 border-4 border-danger-100 rounded-full flex items-center justify-center text-white shadow-lg">
                    <Radio className="w-14 h-14" />
                    <span className="absolute inset-0 rounded-full bg-danger-500 opacity-20 animate-ping" />
                  </div>
                </div>
                <h5 className="font-display font-bold text-danger-600 uppercase tracking-widest mb-2">SOS ACTIVE & BROADCASTING</h5>
                <p className="text-sm text-neutral-500 max-w-xs mx-auto mb-6 leading-relaxed">
                  State police terminal and emergency response channels have locked your GPS. Location is shared with emergency contacts.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <a
                    href="tel:112"
                    className="btn btn-danger gap-2"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Call 112 (Emergency)
                  </a>
                  <button
                    onClick={() => onToggleSOS(false)}
                    className="btn btn-secondary"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Deactivate SOS
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md text-center">
                <button
                  onClick={triggerSOSCountdown}
                  className="w-32 h-32 mx-auto mb-6 bg-danger-50 border-2 border-danger-100 rounded-full flex flex-col items-center justify-center text-danger-600 hover:scale-105 hover:bg-danger-100 transition-all cursor-pointer shadow-sm group"
                >
                  <AlertTriangle className="w-12 h-12 group-hover:animate-bounce" />
                  <span className="text-[10px] font-bold uppercase tracking-wider mt-2">SOS Panic</span>
                </button>
                <h5 className="font-semibold text-neutral-900 mb-2">Trigger Emergency SOS</h5>
                <p className="text-sm text-neutral-500 max-w-xs mx-auto mb-6 leading-relaxed">
                  Hold or click to trigger local safety agencies, women's cell outposts, and medical hotlines. 5-second countdown before activation.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Contacts Tab */}
        {activeTab === "contacts" && (
          <div className="max-h-[300px] overflow-y-auto pr-1" role="tabpanel">
            {contacts.length === 0 ? (
              <div className="text-center py-8 text-neutral-500 text-sm">
                No emergency contacts configured
              </div>
            ) : (
              contacts.map((contact, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-neutral-50 border border-neutral-200 rounded-2xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="badge bg-neutral-100 border-neutral-200 text-neutral-600 text-[10px] font-mono uppercase">
                          {contact.type}
                        </span>
                        <h5 className="font-semibold text-neutral-900">{contact.name}</h5>
                      </div>
                      <p className="text-[10px] text-neutral-500 mt-0.5 flex items-center gap-1 truncate max-w-xs">
                        <MapPin className="w-3 h-3" />
                        {contact.address} · {contact.distance}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`tel:${contact.phone}`}
                    className="btn btn-secondary btn-sm p-2"
                    aria-label={`Call ${contact.name}`}
                  >
                    <Phone className="w-4.5 h-4.5 text-primary-600" />
                  </a>
                </div>
              ))
            )}
          </div>
        )}

        {/* Safe Zones Tab */}
        {activeTab === "zones" && (
          <div className="bg-neutral-900 text-neutral-200 border border-neutral-700 rounded-2xl p-5" role="tabpanel">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-900/30 flex items-center justify-center">
                <LifeBuoy className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <h5 className="font-display font-semibold text-white">CCTV Guarded Safe Node</h5>
                <p className="text-[10px] text-primary-300 font-mono uppercase tracking-wider">Verified secure location</p>
              </div>
            </div>
            <p className="text-sm text-neutral-300 leading-relaxed mb-4">
              Nearest verified secure safe zone point:
              <strong className="text-white block mt-1">{nearestSafeZone || "Loading..."}</strong>
            </p>
            <div className="text-[10px] text-neutral-500 leading-relaxed pt-3 border-t border-neutral-800">
              *Safe zones are 24/7 CCTV guarded police kiosks equipped with automatic emergency call terminals and direct police hotline.
            </div>
          </div>
        )}
      </div>

      {/* Location Sharing Footer */}
      <div className="mt-5 pt-5 border-t border-neutral-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Share2 className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h5 className="font-semibold text-neutral-900 text-sm">Broadcast Coordinates</h5>
            <p className="text-[10px] text-neutral-500 font-mono">End-to-end encrypted location sharing</p>
          </div>
        </div>

        <button
          onClick={() => onToggleLocationShare(!liveLocationShared)}
          className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
            liveLocationShared ? "bg-primary-500" : "bg-neutral-200"
          }`}
          role="switch"
          aria-checked={liveLocationShared}
          aria-label={liveLocationShared ? "Stop sharing location" : "Start sharing location"}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
              liveLocationShared ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}