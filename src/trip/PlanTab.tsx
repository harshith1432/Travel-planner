import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CalendarPlus, Layers, Plus, Printer, Settings, Undo2, Wand2 } from "lucide-react";
import { PlacePhoto } from "../components/Photo";
import { Button, Loading, Modal, NumberField, Field } from "../components/ui";
import { PLANS, UNDO } from "../content/messages";
import { useI18n } from "../i18n";
import { api } from "../lib/api";
import AlertList from "./AlertList";
import CalendarDialog from "./CalendarDialog";
import { DayHeading, DayStops } from "./DayList";
import Issues from "./Issues";
import PrintPlan, { printPlan } from "./PrintPlan";
import SettingsDialog from "./SettingsDialog";
import StopActions from "./StopActions";
import type { TripContext } from "./useTrip";

const MapView = lazy(() => import("./MapView").catch(() => ({ default: MapMissing })));
function MapMissing() {
  const { t } = useI18n();
  return <p>{t("The map could not be loaded. Reload the page to try again.")}</p>;
}

export default function PlanTab(context: TripContext) {
  const { trip, canEdit, change, busy } = context;
  const { t, moment } = useI18n();
  const [dialog, setDialog] = useState<"settings" | "plans" | "calendar" | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [mapDay, setMapDay] = useState(1);
  const list = useRef<HTMLDivElement>(null);
  // Next to the list, the map follows the day that is being read.
  useEffect(() => {
    const sections = [...(list.current?.querySelectorAll<HTMLElement>("[data-day]") ?? [])];
    // The day being read is the last one that starts in the top part of the window; above them all, it is the first.
    const seen = new IntersectionObserver(() => {
      const reading = sections.filter((section) => section.getBoundingClientRect().top < window.innerHeight * 0.4).at(-1) ?? sections[0];
      if (reading) setMapDay(Number(reading.dataset.day));
    }, { rootMargin: "0px 0px -60% 0px" });
    sections.forEach((section) => seen.observe(section));
    return () => seen.disconnect();
  }, [trip.days.length]);
  const near = trip.place?.name ?? trip.destination;
  const undoName = trip.undoLabel && UNDO[trip.undoLabel];
  return (
    <>
      <div className="no-print space-y-5">
        <div className="no-print flex flex-wrap gap-2">
          {canEdit && (
            <>
              {trip.undoLabel && <Button busy={busy} onClick={() => change("/undo")}><Undo2 className="w-4 h-4" aria-hidden="true" />{undoName ? t("Undo: {change}", { change: t(undoName) }) : t("Undo")}</Button>}
              {trip.alternativePlans.length > 1 && <Button onClick={() => setDialog("plans")}><Layers className="w-4 h-4" aria-hidden="true" />{t("Compare plans")}</Button>}
              <Button onClick={() => setDialog("settings")}><Settings className="w-4 h-4" aria-hidden="true" />{t("Dates and settings")}</Button>
            </>
          )}
          <Button onClick={printPlan}><Printer className="w-4 h-4" aria-hidden="true" />{t("Print")}</Button>
          {trip.startDate && <Button onClick={() => setDialog("calendar")}><CalendarPlus className="w-4 h-4" aria-hidden="true" />{t("Add to calendar")}</Button>}
        </div>
        {!trip.startDate && <p className="card p-3 bg-warning-50">{t("Add your dates, so we can check closed days, holidays and weather.")}</p>}
        {trip.planSource === "legacy" && <p className="card p-3 bg-warning-50">{t("This plan was made by an older version and may contain wrong places. Make new plans in “Dates and settings”.")}</p>}
        <AlertList {...context} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] items-start">
          <aside className="no-print space-y-4 lg:order-2 lg:sticky lg:top-24">
            <Issues issues={trip.issues} />
            <section className="space-y-2">
              {trip.days.length > 1 && (
                <div className="flex gap-2 overflow-x-auto" role="group" aria-label={t("Day on the map")}>
                  {trip.days.map((d) => <button key={d.dayNumber} type="button" className={`chip ${d.dayNumber === mapDay ? "active" : ""}`} aria-pressed={d.dayNumber === mapDay} onClick={() => setMapDay(d.dayNumber)}>{t("Day {n}", { n: d.dayNumber })}</button>)}
                </div>
              )}
              <Suspense fallback={<Loading />}><MapView day={trip.days.find((d) => d.dayNumber === mapDay) ?? trip.days[0]} /></Suspense>
            </section>
          </aside>

          <div ref={list} className="space-y-12 min-w-0">
            {trip.days.map((day) => {
              const weather = trip.weather?.days.find((d) => d.date === day.date);
              return (
                <section key={day.dayNumber} data-day={day.dayNumber}>
                  <DayHeading day={day}>
                    {canEdit && (
                      <div className="no-print flex gap-2">
                        <Button small busy={busy} onClick={() => change(`/days/${day.dayNumber}/improve`)}><Wand2 className="w-4 h-4" aria-hidden="true" />{t("Suggest other stops")}</Button>
                        <Button small onClick={() => setAdding(day.dayNumber)}><Plus className="w-4 h-4" aria-hidden="true" />{t("Add")}</Button>
                      </div>
                    )}
                  </DayHeading>
                  {weather && <p className="text-sm text-neutral-600 -mt-3 mb-4">{t("Forecast: {min}–{max} °C, {rain} mm rain", { min: Math.round(weather.minC), max: Math.round(weather.maxC), rain: Math.round(weather.rainMm) })} ({trip.weather!.source}, {moment(trip.weather!.fetchedAt)})</p>}
                  <DayStops day={day} trip={trip} near={near} actions={canEdit ? (stop) => <StopActions stop={stop} day={day} trip={trip} change={change} busy={busy} /> : undefined} />
                </section>
              );
            })}
          </div>
        </div>

        {dialog === "settings" && <SettingsDialog {...context} onClose={() => setDialog(null)} />}
        {dialog === "plans" && <PlansDialog {...context} onClose={() => setDialog(null)} />}
        {dialog === "calendar" && <CalendarDialog trip={trip} onClose={() => setDialog(null)} />}
        {adding !== null && <AddDialog {...context} dayNumber={adding} onClose={() => setAdding(null)} />}
      </div>
      <PrintPlan trip={trip} />
    </>
  );
}

function PlansDialog({ trip, change, busy, onClose }: TripContext & { onClose: () => void }) {
  const { t, rupees } = useI18n();
  return (
    <Modal title={t("Compare plans")} onClose={onClose}>
      <p className="text-neutral-600 mb-4">{t("Choosing a plan replaces your stops. You can undo it.")}</p>
      <ul className="space-y-3">
        {trip.alternativePlans.map((plan) => (
          <li key={plan.planType} className={`border rounded-xl p-3 ${plan.planType === trip.planType ? "border-primary-600" : "border-neutral-200"}`}>
            <div className="grid grid-cols-3 gap-1 mb-3 rounded-lg overflow-hidden">{plan.days.flatMap((d) => d.places).slice(0, 3).map((p) => <PlacePhoto key={p.placeId} id={p.placeId} className="w-full h-20" />)}</div>
            <h3 className="font-semibold">{t(PLANS[plan.planType].name)}</h3>
            <p className="text-sm text-neutral-600">{t(PLANS[plan.planType].about)}</p>
            <p className="text-sm">{t("{n} sights", { n: plan.attractionsCount })} · {t("about {amount}", { amount: rupees(plan.estimatedTotalCost) })} · {t("{n} km on foot", { n: plan.walkingDistanceKm })}{plan.issueCount > 0 && ` · ${t("{n} problems to fix", { n: plan.issueCount })}`}</p>
            <details className="text-sm my-2">
              <summary className="cursor-pointer">{t("Stops")}</summary>
              <ul>{plan.days.map((d) => <li key={d.dayNumber}><strong>{t("Day {n}", { n: d.dayNumber })}:</strong> {d.places.map((p) => p.name).join(", ") || "–"}</li>)}</ul>
            </details>
            <Button small busy={busy} onClick={async () => (await change("/select-plan", "POST", { planType: plan.planType })) && onClose()}>{plan.planType === trip.planType ? t("Go back to the original of this plan") : t("Use this plan")}</Button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function AddDialog({ trip, change, busy, dayNumber, onClose }: TripContext & { dayNumber: number; onClose: () => void }) {
  const { t, rupees } = useI18n();
  const [places, setPlaces] = useState<{ id: string; name: string; fee: number | null; openingHours: string | null }[] | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState<number | null>(60);
  const [cost, setCost] = useState<number | null>(null);
  useEffect(() => {
    api<{ places: NonNullable<typeof places> }>(`/trips/${trip.id}/places?day=${dayNumber}`).then((r) => setPlaces(r.places)).catch((err: Error) => setError(err.message));
  }, [trip.id, dayNumber]);
  const add = async (body: object) => (await change("/stops", "POST", { dayNumber, ...body })) && onClose();
  return (
    <Modal title={t("Add to day {n}", { n: dayNumber })} onClose={onClose}>
      <h3 className="font-semibold mb-2">{t("From our list")}</h3>
      {error ? <p role="alert">{t(error)}</p> : !places ? <Loading /> : !places.length ? <p className="text-neutral-600">{t("Every place on our list is already in your plan or closed on this day.")}</p> : (
        <ul className="divide-y divide-neutral-100 max-h-60 overflow-y-auto">
          {places.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
              <PlacePhoto id={p.id} className="w-16 h-12 rounded-lg flex-shrink-0" />
              <span className="flex-1 min-w-0">{p.name}<span className="block text-sm text-neutral-500">{p.fee === null ? t("Ticket price not known") : p.fee ? rupees(p.fee) : t("Free entry")}{p.openingHours ? ` · ${p.openingHours}` : ""}</span></span>
              <Button small busy={busy} onClick={() => add({ placeId: p.id })}>{t("Add")}</Button>
            </li>
          ))}
        </ul>
      )}
      <form className="mt-5 pt-5 border-t border-neutral-200 space-y-3" onSubmit={(e) => { e.preventDefault(); void add({ name, minutes, cost }); }}>
        <h3 className="font-semibold">{t("Something else")}</h3>
        <Field label={t("Name")} required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label={t("Time there (minutes)")} required min={10} max={600} value={minutes} onValue={setMinutes} />
          <NumberField label={t("Ticket per person (₹)")} min={0} value={cost} onValue={setCost} />
        </div>
        <Button type="submit" kind="primary" busy={busy}>{t("Add")}</Button>
      </form>
    </Modal>
  );
}
