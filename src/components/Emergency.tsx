import { useState } from "react";
import { Phone } from "lucide-react";
import { LIMITS } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { mapSearch } from "../lib/links";
import { Button, Section } from "./ui";

export const HELPLINES = [
  ["1363", msg("Tourist helpline, day and night, 12 languages")],
  ["181", msg("Women's helpline")],
  ["108", msg("Ambulance (most states)")],
  ["139", msg("Railway help")],
  ["1930", msg("Online fraud")],
] as const;

/** Works without a login and without a connection. */
export default function Emergency({ contacts = [] }: { contacts?: { name: string; phone: string }[] }) {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [text, setText] = useState("");

  const locate = () => {
    setMessage(t("Finding where you are…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setText(t("I need help. I am here: {link}", { link: mapSearch(`${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`) }));
        setMessage(t("Found, to within about {n} m. Nothing has been sent yet.", { n: Math.round(coords.accuracy) }));
      },
      () => setMessage(t("We could not find where you are. Tell people a landmark near you.")),
      { enableHighAccuracy: true, timeout: 15_000 }
    );
  };
  return (
    <Section title={t("Emergency")}>
      <a href="tel:112" className="btn btn-danger btn-lg w-full sm:w-auto"><Phone className="w-5 h-5" aria-hidden="true" />{t("Call 112")}</a>
      <p className="mt-2">{t("Police, fire and ambulance anywhere in India.")} {t(LIMITS.noContact)}</p>
      {contacts.length > 0 && (
        <ul className="flex flex-wrap gap-2 mt-4">
          {contacts.map((c) => <li key={c.name + c.phone}><a className="btn btn-secondary" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{t("Call {name}", { name: c.name })}</a></li>)}
        </ul>
      )}
      <div className="mt-4">
        {"geolocation" in navigator && <Button onClick={locate}>{t("Get a message with my location")}</Button>}
        {message && <p className="mt-2" role="status">{message}</p>}
        {text && (
          <>
            <p className="text-sm break-all bg-neutral-50 rounded-lg p-2 my-2">{text}</p>
            <div className="flex flex-wrap gap-2">
              <a className="btn btn-secondary" href={`sms:?&body=${encodeURIComponent(text)}`}>{t("Send by SMS")}</a>
              <a className="btn btn-secondary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>{t("Send on WhatsApp")}</a>
            </div>
          </>
        )}
      </div>
      <ul className="mt-5 divide-y divide-neutral-100">
        {HELPLINES.map(([number, label]) => <li key={number} className="py-2 flex justify-between gap-3"><span>{t(label)}</span><a className="font-semibold text-primary-700 underline px-2" href={`tel:${number}`}>{number}</a></li>)}
      </ul>
    </Section>
  );
}
