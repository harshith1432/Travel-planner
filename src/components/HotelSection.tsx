import { BedDouble, Star, MapPin, ExternalLink, CheckCircle2, Wifi, Car, Utensils, Waves } from "lucide-react";
import { buildHotelLinks } from "../lib/bookingLinks";

interface HotelSectionProps {
  hotel: {
    hotelName: string;
    rating: number;
    pricePerNight: number;
    amenities: string[];
    locationDescription: string;
    distanceFromCenter: string;
  } | null;
  city: string;
  nights: number;
}

const AMENITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "Free WiFi": Wifi,
  "Parking": Car,
  "Breakfast": Utensils,
  "Pool": Waves,
  "AC": Wifi,
  "Restaurant": Utensils,
};

export default function HotelSection({ hotel, city, nights }: HotelSectionProps) {
  if (!hotel) return null;
  const links = buildHotelLinks(hotel.hotelName, city);
  const totalPrice = hotel.pricePerNight * Math.max(1, nights);

  return (
    <div className="card card-elevated p-6 animate-in">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 rounded-xl bg-primary-100 flex items-center justify-center">
          <BedDouble className="w-5.5 h-5.5 text-primary-600" />
        </div>
        <h3 className="font-display font-semibold text-neutral-900">Where to stay</h3>
        <span className="badge badge-primary ml-auto">Recommended</span>
      </div>

      <div className="grid sm:grid-cols-[1fr_auto] gap-6 items-start">
        <div>
          <h4 className="font-display font-bold text-xl text-neutral-900 mb-1">{hotel.hotelName}</h4>
          <p className="text-sm text-neutral-500 flex items-center gap-1 mb-3">
            <MapPin className="w-4 h-4" />
            {hotel.locationDescription} · {hotel.distanceFromCenter} from center
          </p>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-1.5 bg-primary-50 border border-primary-100 px-3 py-1.5 rounded-xl">
              <Star className="w-4 h-4 text-primary-500 fill-primary-200" />
              <span className="font-semibold text-primary-700">{hotel.rating}</span>
              <span className="text-xs text-primary-600">Excellent</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {hotel.amenities.map((a) => {
              const Icon = AMENITY_ICONS[a] || CheckCircle2;
              return (
                <span key={a} className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl">
                  <Icon className="w-4 h-4 text-primary-600" />
                  {a}
                </span>
              );
            })}
          </div>
        </div>

        <div className="sm:text-right shrink-0 flex flex-col items-end gap-3">
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 min-w-[180px]">
            <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wide block mb-1">Per night</span>
            <span className="font-display font-extrabold text-3xl text-neutral-900">₹{hotel.pricePerNight.toLocaleString()}</span>
            <span className="text-sm text-neutral-500 mt-1 block">
              ₹{totalPrice.toLocaleString()} total · {Math.max(1, nights)} night{Math.max(1, nights) > 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary gap-1.5 flex-1 justify-center"
              >
                {link.label}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[10px] text-neutral-400 mt-4 text-center">
        Prices shown are estimates from our planning data — check the live price on the provider's site before booking.
      </p>
    </div>
  );
}