import { useState } from "react";
import {
  ShieldAlert,
  Phone,
  MapPin,
  Share2,
  LifeBuoy,
  PhoneCall,
  AlertTriangle,
  LocateFixed,
  MessageSquare,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { SafetyContact } from "../types";
import { buildCoordsLink, buildPlaceSearchLink } from "../lib/bookingLinks";

interface SafetySOSPanelProps {
  contacts: SafetyContact[];
}

interface Position {
  lat: string;
  lon: string;
  accuracyMeters: number;
  time: string;
}

const NEARBY_LINKS = [
  { label: "Police stations near me", url: buildPlaceSearchLink("police station", "near me") },
  { label: "Hospitals near me", url: buildPlaceSearchLink("hospital", "near me") },
];

function describeLocationError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location access is blocked. Allow location for this site in your browser settings, then try again.";
    case err.TIMEOUT:
      return "Finding your location took too long. Move near a window or outdoors, then try again.";
    default:
      return "Your location is unavailable right now. Check that location is turned on for this device, then try again.";
  }
}

export default function SafetySOSPanel({ contacts = [] }: SafetySOSPanelProps) {
  const [activeTab, setActiveTab] = useState<"sos" | "contacts" | "nearby">("sos");
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLocate = () => {
    if (!("geolocation" in navigator)) {
      setError("This browser can't read your location. Describe where you are when you call or text.");
      return;
    }
    setError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        setPosition({
          lat: coords.latitude.toFixed(6),
          lon: coords.longitude.toFixed(6),
          accuracyMeters: Math.round(coords.accuracy),
          time: new Date(timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        });
        setLocating(false);
      },
      (err) => {
        setError(describeLocationError(err));
        setLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  };

  const message = position
    ? `I need help. My location at ${position.time} (accurate to about ${position.accuracyMeters} m): ${buildCoordsLink(position.lat, position.lon)}`
    : "";

  const handleShare = async () => {
    try {
      await navigator.share({ text: message });
    } catch (err) {
      // AbortError just means the user closed the share sheet
      if ((err as Error).name !== "AbortError") setError("Could not open the share menu. Use SMS or WhatsApp instead.");
    }
  };

  const tabs = [
    { id: "sos", label: "SOS", icon: AlertTriangle },
    { id: "contacts", label: "Contacts", icon: Phone },
    { id: "nearby", label: "Nearby", icon: LifeBuoy },
  ];

  return (
    <div className="card card-elevated p-6 flex flex-col min-h-[480px]">
      <div className="flex-1">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-danger-50 flex items-center justify-center">
              <ShieldAlert className="w-5.5 h-5.5 text-danger-600" />
            </div>
            <h4 className="font-display font-semibold text-neutral-900">Safety & SOS</h4>
          </div>

          <div className="flex flex-wrap gap-1 bg-neutral-100 rounded-xl p-1" role="tablist">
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
                <tab.icon className="w-4 h-4 hidden sm:block" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* SOS Tab */}
        {activeTab === "sos" && (
          <div className="w-full max-w-md mx-auto py-4" role="tabpanel">
            <a href="tel:112" className="btn btn-danger btn-lg w-full gap-3">
              <PhoneCall className="w-6 h-6" />
              Call 112 (Emergency)
            </a>
            <p className="text-sm text-neutral-600 text-center mt-3 leading-relaxed">
              This app does not contact the police, emergency services or your contacts for you. You need to call or send a message yourself.
            </p>

            <div className="mt-6 pt-6 border-t border-neutral-200">
              <h5 className="font-semibold text-neutral-900 mb-1">Send your location</h5>
              <p className="text-sm text-neutral-500 mb-4 leading-relaxed">
                Get your position, then choose who to send it to. Nothing is sent until you press send in your messaging app.
              </p>

              <button onClick={handleLocate} disabled={locating} className="btn btn-secondary w-full">
                <LocateFixed className="w-4 h-4" />
                {locating ? "Finding your location…" : position ? "Update my location" : "Get my location"}
              </button>

              {error && (
                <p className="mt-3 p-3 rounded-xl bg-warning-50 border border-warning-500 text-sm text-neutral-900" role="alert">
                  {error} You can still call 112.
                </p>
              )}

              {position && (
                <div className="mt-4 p-4 bg-neutral-50 border border-neutral-200 rounded-2xl">
                  <p className="font-mono font-semibold text-neutral-900">
                    {position.lat}, {position.lon}
                  </p>
                  <p className="text-sm text-neutral-500 mt-1">
                    Accurate to about {position.accuracyMeters} m, read at {position.time}
                  </p>
                  <a
                    href={buildCoordsLink(position.lat, position.lon)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 mt-2"
                  >
                    Check it on Google Maps
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {/* "?&body=" is the form both iOS and Android accept without a recipient */}
                    <a href={`sms:?&body=${encodeURIComponent(message)}`} className="btn btn-primary flex-1">
                      <MessageSquare className="w-4 h-4" />
                      SMS
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary flex-1"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                    {"share" in navigator && (
                      <button onClick={handleShare} className="btn btn-secondary flex-1">
                        <Share2 className="w-4 h-4" />
                        Other apps
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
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

        {/* Nearby Help Tab */}
        {activeTab === "nearby" && (
          <div className="w-full max-w-md mx-auto py-4" role="tabpanel">
            <p className="text-sm text-neutral-500 mb-4 leading-relaxed">
              These open a Google Maps search. Check opening hours and phone numbers there before you go.
            </p>
            <div className="flex flex-col gap-3">
              {NEARBY_LINKS.map((link) => (
                <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  <MapPin className="w-4 h-4" />
                  {link.label}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
