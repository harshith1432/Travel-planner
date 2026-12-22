import { useEffect, useRef, useState } from "react";
import { Navigation, BellRing, MapPin, CheckCircle2, ExternalLink, LocateFixed, Bell, BellOff, PlayCircle, StopCircle, Flag, Clock, DollarSign } from "lucide-react";
import { buildTransportActions } from "../lib/bookingLinks";
import { haversineKm, timeStringToMinutes, durationStringToMinutes } from "../lib/geo";

interface LiveTripModeProps {
  activities: any[];
}

type Phase = "at-activity" | "move-now" | "traveling";

const ARRIVAL_RADIUS_KM = 0.3;

export default function LiveTripMode({ activities }: LiveTripModeProps) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("at-activity");
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"
  );
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const current = activities[index];
  const next = activities[index + 1];
  const progress = activities.length > 0 ? ((index + (phase !== "at-activity" ? 1 : 0)) / activities.length) * 100 : 0;

  const fireMoveAlert = () => {
    setPhase("move-now");
    if (notifPermission === "granted" && "Notification" in window) {
      try {
        new Notification("Time to move", {
          body: next ? `Head to ${next.location} now.` : "This was your last stop for today.",
        });
      } catch {
        // Notification constructor can throw in some contexts
      }
    }
  };

  useEffect(() => {
    if (!started || !current || phase !== "at-activity") return;
    const check = () => {
      const endMin = timeStringToMinutes(current.time) + durationStringToMinutes(current.duration);
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      if (nowMin >= endMin - 5) fireMoveAlert();
    };
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, [started, index, phase]);

  const handleStart = async () => {
    setStarted(true);
    setLocationError(null);

    if ("Notification" in window && Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }

    if ("geolocation" in navigator) {
      const id = navigator.geolocation.watchPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        (err) => setLocationError(err.message || "Couldn't get your location."),
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
      );
      watchIdRef.current = id;
    } else {
      setLocationError("Geolocation isn't supported in this browser.");
    }
  };

  const handleStop = () => {
    setStarted(false);
    if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
  };

  useEffect(() => () => {
    if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  const handleArrived = () => {
    setIndex((i) => i + 1);
    setPhase("at-activity");
  };

  if (!activities.length) return null;

  const distanceToNext =
    userLocation && next?.lat != null && next?.lon != null
      ? haversineKm(userLocation, { lat: next.lat, lon: next.lon })
      : null;
  const isClose = distanceToNext != null && distanceToNext <= ARRIVAL_RADIUS_KM;

  const actions =
    next?.transportFromPrevious && current?.lat != null && current?.lon != null && next?.lat != null && next?.lon != null
      ? buildTransportActions(next.transportFromPrevious.mode, { lat: current.lat, lon: current.lon, name: current.location }, { lat: next.lat, lon: next.lon, name: next.location })
      : [];

  return (
    <div className="card card-elevated p-6 bg-gradient-to-br from-neutral-900 to-neutral-800 text-white relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
          <defs>
            <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      {/* Header */}
      <div className="relative flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Navigation className="w-5.5 h-5.5 text-primary-400" />
          </div>
          <div>
            <h3 className="font-display font-semibold">Live Trip Mode</h3>
            <p className="text-sm text-neutral-400">Real-time GPS tracking & move alerts</p>
          </div>
        </div>

        {!started ? (
          <button onClick={handleStart} className="btn btn-primary gap-2">
            <PlayCircle className="w-4 h-4" />
            Start Tracking
          </button>
        ) : (
          <button onClick={handleStop} className="btn btn-danger gap-2">
            <StopCircle className="w-4 h-4" />
            Stop Tracking
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="relative mb-5">
        <div className="flex justify-between text-xs text-neutral-400 mb-2">
          <span>Stop {index + 1} of {activities.length}</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <div className="w-full bg-neutral-700 h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {!started ? (
        <div className="card p-6 text-center border-2 border-dashed border-neutral-700 bg-neutral-800/50">
          <div className="w-16 h-16 rounded-2xl bg-primary-500/20 flex items-center justify-center mx-auto mb-4">
            <Flag className="w-8 h-8 text-primary-400" />
          </div>
          <h4 className="font-semibold text-white mb-2">Ready to start live tracking?</h4>
          <p className="text-neutral-400 text-sm max-w-md mx-auto">
            Enable real-time GPS tracking, move-time notifications, and arrival detection for today's itinerary.
            We'll request location and notification permissions. Your location stays on this device and is not shared with anyone.
          </p>
        </div>
      ) : !current ? (
        <div className="card p-6 text-center bg-primary-500/10 border-primary-200">
          <div className="w-16 h-16 rounded-2xl bg-primary-500/20 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-primary-400" />
          </div>
          <h4 className="font-semibold text-white mb-2">Day Complete!</h4>
          <p className="text-neutral-400 text-sm">You've finished all planned stops for today.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Status Indicators */}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${
              notifPermission === "granted" ? "bg-primary-500/20 text-primary-300" : "bg-neutral-700 text-neutral-400"
            }`}>
              {notifPermission === "granted" ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              {notifPermission === "granted" ? "Notifications active" : notifPermission === "unsupported" ? "Notifications unsupported" : "Notifications off"}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${
              userLocation ? "bg-primary-500/20 text-primary-300" : "bg-warning-500/20 text-warning-300"
            }`}>
              <LocateFixed className="w-3.5 h-3.5" />
              {userLocation ? "Location on (this device only)" : locationError || "Acquiring location…"}
            </span>
          </div>

          {/* Current Activity */}
          <div className="card p-5 border-primary-500/20 bg-primary-500/5">
            <span className="badge badge-primary mb-2">Current Stop</span>
            <h4 className="font-display font-semibold text-lg text-white mb-1">{current.activity}</h4>
            <p className="text-neutral-400 flex items-center gap-1">
              <MapPin className="w-4 h-4" /> {current.location}
            </p>
            {current.time && (
              <p className="text-sm text-neutral-500 mt-1 font-mono">Scheduled: {current.time}</p>
            )}
          </div>

          {/* Phase: At Activity */}
          {phase === "at-activity" && (
            <button
              onClick={fireMoveAlert}
              className="btn btn-primary w-full gap-2 py-3 text-lg"
            >
              <BellRing className="w-5 h-5" />
              I'm ready to leave now
            </button>
          )}

          {/* Phase: Moving / Traveling */}
          {phase !== "at-activity" && next && (
            <div className="card p-5 bg-primary-500/10 border-primary-500/20">
              <div className="flex items-center gap-2 text-primary-300 font-semibold mb-3">
                <BellRing className="w-5 h-5" />
                <span>Time to move — head to {next.location}</span>
              </div>

              {next.transportFromPrevious && (
                <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-300 mb-4">
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-neutral-800 rounded-xl">
                    {next.transportFromPrevious.mode}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    ~{next.transportFromPrevious.estMinutes} min
                  </span>
                  {next.transportFromPrevious.estCost > 0 && (
                    <span className="flex items-center gap-1.5 font-mono text-primary-400">
                      <DollarSign className="w-3.5 h-3.5" />
                      {next.transportFromPrevious.estCost}
                    </span>
                  )}
                </div>
              )}

              {actions.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {actions.map((a) => (
                    <a
                      key={a.label}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm gap-1.5"
                    >
                      {a.label}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              )}

              {isClose && (
                <p className="text-sm text-primary-300 font-semibold mb-3 flex items-center gap-1.5">
                  <LocateFixed className="w-4 h-4" />
                  You're close — arriving at {next.location}
                </p>
              )}

              <button
                onClick={handleArrived}
                className="btn btn-primary w-full gap-2 py-3"
              >
                <CheckCircle2 className="w-5 h-5" />
                I've arrived at {next.location}
              </button>
            </div>
          )}

          {phase !== "at-activity" && !next && (
            <div className="card p-4 text-center text-neutral-400">
              This was the last stop planned for today.
            </div>
          )}
        </div>
      )}
    </div>
  );
}