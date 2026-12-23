import { useCallback, useEffect, useRef, useState } from "react";
import { useToaster } from "../components/Toaster";
import { useI18n } from "../i18n";
import { api, ApiError } from "../lib/api";
import { forgetTrip, savedTrip, saveTrip } from "../lib/offline";
import type { Trip } from "../lib/types";

export interface TripContext {
  trip: Trip;
  canEdit: boolean;
  /** Set while the screen shows a copy saved on this device. */
  savedAt: string | null;
  busy: boolean;
  /** Sends a change and shows the new plan. Resolves to false, after a message, if it failed. */
  change: (path: string, method?: string, body?: unknown) => Promise<boolean>;
  reload: () => Promise<void>;
}

export function useTrip(id: string) {
  const { t } = useI18n();
  const { toast } = useToaster();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const show = useCallback((next: Trip) => {
    setTrip(next);
    setSavedAt(null);
    void saveTrip(next);
  }, []);

  const reload = useCallback(async () => {
    setError("");
    try {
      show((await api<{ trip: Trip }>(`/trips/${id}`)).trip);
    } catch (err) {
      const failure = err as ApiError;
      if (failure.status === 404) await forgetTrip(id);
      const saved = failure.isOffline ? await savedTrip(id) : undefined;
      if (!saved) return setError(failure.message);
      setTrip(saved.value);
      setSavedAt(saved.savedAt);
    }
  }, [id, show]);

  useEffect(() => {
    setTrip(null);
    void reload();
    const online = () => void reload();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [reload]);

  const change = useCallback(
    async (path: string, method = "POST", body?: unknown) => {
      // One change at a time: two quick taps must not run the same edit twice.
      if (running.current) return false;
      running.current = true;
      setBusy(true);
      try {
        const { trip: next } = await api<{ trip: Trip }>(`/trips/${id}${path}`, method, body);
        show(next);
        return true;
      } catch (err) {
        toast({ type: "error", title: t("Nothing was changed"), message: t((err as Error).message) });
        return false;
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [id, show, t, toast]
  );

  return { trip, savedAt, error, busy, change, reload };
}
