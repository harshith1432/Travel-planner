import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useI18n } from "../i18n";
import { isPoint } from "../lib/links";
import { isPause } from "./DayList";
import type { PublicTrip, TripDay } from "../lib/types";

// The public OpenStreetMap server is for light use. A busy site needs its own tile service.
const TILE_URL = import.meta.env.VITE_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = import.meta.env.VITE_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export default function MapView({ day }: { day: TripDay | PublicTrip["days"][number] }) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const created = L.map(box.current!, { scrollWheelZoom: false });
    L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(created);
    map.current = created;
    layer.current = L.layerGroup().addTo(created);
    return () => {
      created.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    // Numbered like the list below, so stops without a position keep their number.
    const stops = day.activities.filter((stop) => !isPause(stop)).flatMap((stop, i) => (isPoint(stop) ? [{ number: i + 1, name: stop.location, at: [stop.lat, stop.lon] as [number, number] }] : []));
    const points = stops.map((s) => s.at);
    for (const { number, name, at } of stops) {
      const label = document.createElement("span");
      label.textContent = name;
      const icon = L.divIcon({ className: "", html: `<span class="map-pin">${number}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
      L.marker(at, { icon, title: name, alt: `${number}. ${name}` }).bindPopup(label).addTo(layer.current);
    }
    if (points.length > 1) L.polyline(points, { color: "#0b7467", dashArray: "6 6" }).addTo(layer.current);
    if (points.length) map.current.fitBounds(L.latLngBounds(points).pad(0.2), { maxZoom: 15, animate: false });
    else map.current.setView([22.5, 79], 4);
  }, [day]);

  return (
    <div className="no-print">
      <div ref={box} role="region" className="h-64 lg:h-96 rounded-2xl overflow-hidden border border-neutral-200 isolate" aria-label={t("Map of day {n}", { n: day.dayNumber })} />
      <p className="text-sm text-neutral-500 mt-1">{t("Lines show the order of stops, not the road.")}</p>
    </div>
  );
}
