import { useCallback, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { useParams } from "react-router-dom";
import { CoverPhoto } from "../components/Photo";
import { Button, Failure, Loading } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";
import type { PublicTrip } from "../lib/types";
import { DayHeading, DayStops } from "../trip/DayList";

export default function SharedTrip() {
  const { t } = useI18n();
  const { token } = useParams();
  const [trip, setTrip] = useState<PublicTrip | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api<{ trip: PublicTrip }>(`/public/trips/${token}`).then((r) => setTrip(r.trip)).catch((err: Error) => setError(err.message));
  }, [token]);
  useEffect(load, [load]);
  if (error) return <Failure message={error} onRetry={load} />;
  if (!trip) return <Loading />;
  const place = trip.place?.name ?? trip.destination;
  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <CoverPhoto destination={place} eager className="no-print w-full h-56 sm:h-72 rounded-3xl" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold">{t("Trip to {place}", { place })}</h1>
        <Button className="no-print" onClick={() => window.print()}><Printer className="w-4 h-4" aria-hidden="true" />{t("Print")}</Button>
      </div>
      {trip.days.map((day) => (
        <section key={day.dayNumber}>
          <DayHeading day={day} />
          <DayStops day={day} near={place} />
        </section>
      ))}
    </div>
  );
}
