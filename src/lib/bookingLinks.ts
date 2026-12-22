export interface Coord {
  lat: number;
  lon: number;
  name?: string;
}

export interface ActionLink {
  label: string;
  url: string;
}

/** Google Maps place search — works for any named place, no API key needed. */
export function buildPlaceSearchLink(name: string, city: string): string {
  const query = encodeURIComponent(`${name} ${city}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** Google Maps pin at exact coordinates. */
export function buildCoordsLink(lat: string, lon: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

/** Google Maps directions deep link — real public URL scheme, no API key needed. Shows actual bus stops/routes for transit mode. */
function buildDirectionsLink(origin: Coord, dest: Coord, mode: "walking" | "transit" | "driving"): string {
  const originParam = `${origin.lat},${origin.lon}`;
  const destParam = `${dest.lat},${dest.lon}`;
  return `https://www.google.com/maps/dir/?api=1&origin=${originParam}&destination=${destParam}&travelmode=${mode}`;
}

/**
 * Uber's documented Universal Link format (developer.uber.com/docs/riders/ride-requests/tutorials/deep-links) —
 * opens the Uber app with pickup/dropoff prefilled if installed, otherwise falls back to a web booking flow.
 * This is a real, stable, working booking link.
 */
function buildUberLink(origin: Coord, dest: Coord): string {
  const params = new URLSearchParams({
    action: "setPickup",
    "pickup[latitude]": String(origin.lat),
    "pickup[longitude]": String(origin.lon),
    "dropoff[latitude]": String(dest.lat),
    "dropoff[longitude]": String(dest.lon),
  });
  if (origin.name) params.set("pickup[nickname]", origin.name);
  if (dest.name) params.set("dropoff[nickname]", dest.name);
  return `https://m.uber.com/ul/?${params.toString()}`;
}

/**
 * Returns the booking/navigation action(s) for a transport leg, based on its mode.
 * Ola and Rapido don't publish a stable web deep-link format for prefilling pickup/dropoff
 * (their app-only custom URI schemes are undocumented and break easily) — rather than fake
 * precision, those open the real app/site so the user can book for real, just without
 * auto-filled locations.
 */
export function buildTransportActions(mode: string, origin: Coord | null, dest: Coord): ActionLink[] {
  const from = origin ?? dest;

  switch (mode) {
    case "Walk":
      return [{ label: "Walking directions", url: buildDirectionsLink(from, dest, "walking") }];
    case "Metro":
      return [{ label: "Transit directions (routes & stops)", url: buildDirectionsLink(from, dest, "transit") }];
    case "Auto":
      return [
        { label: "Directions", url: buildDirectionsLink(from, dest, "driving") },
        { label: "Book Uber", url: buildUberLink(from, dest) },
        { label: "Open Rapido", url: "https://rapido.bike/" },
      ];
    case "Cab":
      return [
        { label: "Book Uber", url: buildUberLink(from, dest) },
        { label: "Open Ola", url: "https://www.olacabs.com/" },
        { label: "Directions", url: buildDirectionsLink(from, dest, "driving") },
      ];
    default:
      return [{ label: "Directions", url: buildDirectionsLink(from, dest, "driving") }];
  }
}

/** Multiple OTA search links for the same hotel, so the user can actually compare prices. */
export function buildHotelLinks(hotelName: string, city: string): ActionLink[] {
  const q = encodeURIComponent(`${hotelName} ${city}`);
  return [
    { label: "Booking.com", url: `https://www.booking.com/searchresults.html?ss=${q}` },
    { label: "MakeMyTrip", url: `https://www.makemytrip.com/hotels/hotel-listing/?checkin=&city=${encodeURIComponent(city)}&searchText=${q}` },
    { label: "Goibibo", url: `https://www.goibibo.com/hotels/find-hotels/?city=${encodeURIComponent(city)}&q=${q}` },
    { label: "Compare on Google Hotels", url: `https://www.google.com/travel/hotels?q=${q}` },
  ];
}

export type BookableType = "Hotel" | "Activity" | "Transport";

interface BookingLinkParams {
  type: BookableType;
  name: string;
  city: string;
}

/** Kept for existing callers (activity "Find & Book" button) — single best-effort link. */
export function buildBookingLink({ type, name, city }: BookingLinkParams): string {
  if (type === "Hotel") return buildHotelLinks(name, city)[0].url;
  return buildPlaceSearchLink(name, city);
}
