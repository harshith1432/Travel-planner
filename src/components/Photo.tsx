import { useState } from "react";
import { MapPin } from "lucide-react";
import { findDestination } from "../content/destinations";
import { PHOTOS } from "../content/photos";

export const credit = (id: string) => `© ${PHOTOS[id].by}, ${PHOTOS[id].licence}`;

/** A quiet block in the brand colour, dark under white words, where we have no photo, or where it could not be loaded. */
function NoPhoto({ className, dark }: { className: string; dark?: boolean }) {
  return (
    <div className={`flex items-center justify-center ${dark ? "bg-primary-700 text-primary-300" : "bg-primary-100 text-primary-600"} ${className}`} aria-hidden="true">
      <MapPin className="w-1/4 max-w-10 h-auto" />
    </div>
  );
}

/** The photo of one place on our list. The name is always written next to it, so it has no alt text. */
export function PlacePhoto({ id, className = "" }: { id: string | null | undefined; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!id || !PHOTOS[id] || failed) return <NoPhoto className={className} />;
  return <img src={`/photos/${id}.webp`} width={720} height={480} loading="lazy" decoding="async" alt="" title={credit(id)} className={`object-cover ${className}`} onError={() => setFailed(true)} />;
}

/** The wide photo of a destination, found from whatever people typed. */
export function CoverPhoto({ destination, className = "", eager = false }: { destination: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState("");
  const key = findDestination(destination)?.key;
  const id = `cover-${key}`;
  if (!key || !PHOTOS[id] || failed === id) return <NoPhoto dark className={className} />;
  return (
    <img
      src={`/photos/${id}.webp`}
      srcSet={`/photos/${id}-small.webp 800w, /photos/${id}.webp 1800w`}
      sizes={eager ? "100vw" : "(min-width: 64rem) 33vw, 100vw"}
      width={1800} height={900} loading={eager ? "eager" : "lazy"} decoding="async" alt="" title={credit(id)}
      className={`object-cover ${className}`}
      onError={() => setFailed(id)}
    />
  );
}
