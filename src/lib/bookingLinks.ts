export type BookableType = "Hotel" | "Activity" | "Transport";

interface BookingLinkParams {
  type: BookableType;
  name: string;
  city: string;
}

/**
 * Builds a real public search URL on the actual provider's site. There's no reliable
 * public deep-link for Indian transport bookers (IRCTC/redBus) without a partner
 * integration, so transport falls back to a Google Maps search too — better to be
 * upfront about that than fake a working link.
 */
export function buildBookingLink({ type, name, city }: BookingLinkParams): string {
  const query = encodeURIComponent(`${name} ${city}`);

  if (type === "Hotel") {
    return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(name + " " + city)}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
