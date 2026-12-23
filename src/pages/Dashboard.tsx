import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { addDays, todayInIndia } from "../../shared/dates";
import { useToaster } from "../components/Toaster";
import { CoverPhoto } from "../components/Photo";
import { Button, Failure, Loading, Modal } from "../components/ui";
import { useI18n } from "../i18n";
import { api, ApiError } from "../lib/api";
import { forgetTrip, savedTrips } from "../lib/offline";
import type { TripSummary } from "../lib/types";

export default function Dashboard() {
  const { t, rupees, date } = useI18n();
  const { toast } = useToaster();
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<TripSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setTrips((await api<{ trips: TripSummary[] }>("/trips")).trips);
      setOffline(false);
    } catch (err) {
      const saved = (err as ApiError).isOffline ? await savedTrips() : [];
      if (!saved.length) return setError((err as Error).message);
      setTrips(saved.map(({ value }) => ({ ...value, isOwner: value.role === "owner", estimatedTotalCost: (value.costs.low + value.costs.high) / 2 })));
      setOffline(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/trips/${deleting.id}`, "DELETE");
      await forgetTrip(deleting.id);
      setTrips((list) => list!.filter((trip) => trip.id !== deleting.id));
      setDeleting(null);
      toast({ type: "success", title: t("Trip deleted") });
    } catch (err) {
      if ((err as ApiError).status === 404) {
        // This list is out of date: the trip was deleted in another tab, or by an earlier try whose answer got lost.
        await forgetTrip(deleting.id);
        setDeleting(null);
        toast({ type: "info", title: t("This trip is no longer in your account"), message: t("We have updated your list.") });
        return await load();
      }
      toast({ type: "error", title: t("The trip was not deleted"), message: t((err as Error).message) });
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Failure message={error} onRetry={load} />;
  if (!trips) return <Loading />;
  const today = todayInIndia();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-4xl font-semibold">{t("My trips")}</h1>
        <Link to="/trips/new" className="btn btn-primary"><Plus className="w-4 h-4" aria-hidden="true" />{t("Plan a new trip")}</Link>
      </div>
      {offline && <p className="card p-3 mb-4 bg-warning-50" role="status">{t("You are offline. These are the trips saved on this device.")}</p>}
      {!trips.length && (
        <div className="card overflow-hidden text-center max-w-2xl mx-auto">
          <CoverPhoto destination="Udaipur" eager className="w-full h-64" />
          <div className="p-8">
            <p className="text-lg mb-5">{t("You have no trips yet. Plan your first one.")}</p>
            <Link to="/trips/new" className="btn btn-primary btn-lg">{t("Plan my trip")}</Link>
          </div>
        </div>
      )}
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {trips.map((trip) => {
          const active = trip.startDate && trip.startDate <= today && today <= addDays(trip.startDate, trip.durationDays - 1);
          return (
            <li key={trip.id} className="card card-link overflow-hidden relative">
              <div className="overflow-hidden"><CoverPhoto destination={trip.destination} className="zoom w-full h-48" /></div>
              <div className="p-5">
                <h2 className="font-display font-semibold text-2xl">
                  <Link to={active ? `/trips/${trip.id}?tab=today` : `/trips/${trip.id}`} className="after:absolute after:inset-0">{trip.destination}</Link>
                </h2>
                <p className="text-neutral-600">{trip.startDate ? date(trip.startDate) : t("No dates yet")} · {t("{n} days", { n: trip.durationDays })}</p>
                <p className="text-neutral-600">{t("{n} people", { n: trip.travelersCount })} · {t("about {amount}", { amount: rupees(trip.estimatedTotalCost) })}</p>
                <div className="flex gap-2 mt-2">
                  {active && <span className="badge badge-success">{t("Now")}</span>}
                  {!trip.isOwner && <span className="badge badge-neutral">{t("Shared with you")}</span>}
                </div>
              </div>
              {trip.isOwner && !offline && (
                <button type="button" className="absolute top-3 right-3 z-10 p-2.5 rounded-full bg-white text-neutral-600 hover:bg-danger-50 hover:text-danger-600" onClick={() => setDeleting(trip)} aria-label={t("Delete the trip to {place}", { place: trip.destination })}>
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {deleting && (
        <Modal title={t("Delete the trip to {place}?", { place: deleting.destination })} onClose={() => setDeleting(null)}>
          <p className="mb-6">{t("The plan, expenses and votes are deleted for everyone on the trip. This cannot be undone.")}</p>
          <div className="flex gap-3 justify-end">
            <Button onClick={() => setDeleting(null)}>{t("Keep it")}</Button>
            <Button kind="danger" busy={busy} onClick={remove}>{t("Delete")}</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
