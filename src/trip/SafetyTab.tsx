import { useCallback, useEffect, useState } from "react";
import Emergency from "../components/Emergency";
import { useToaster } from "../components/Toaster";
import { Button, Check, Field, Section } from "../components/ui";
import { LIMITS } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { api, ApiError } from "../lib/api";
import { CONTACTS_KEY } from "../lib/offline";
import type { Safety } from "../lib/types";

const STATUS: Record<string, string> = {
  awaiting_contact: msg("Waiting for your contact to say yes"),
  active: msg("On"),
  declined: msg("Your contact said no. Nobody will be emailed."),
  safe: msg("You checked in"),
  alerted: msg("Your contact was emailed"),
  cancelled: msg("Cancelled"),
  expired: msg("Your contact did not answer in time. Nobody was emailed."),
};
const storedContacts = (): Safety["contacts"] => {
  try {
    return JSON.parse(localStorage.getItem(CONTACTS_KEY) ?? "[]");
  } catch {
    return [];
  }
};

export default function SafetyTab() {
  const { t, moment } = useI18n();
  const { toast } = useToaster();
  const [safety, setSafety] = useState<Safety | null>(null);
  const [contacts, setContacts] = useState(storedContacts);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [person, setPerson] = useState({ name: "", phone: "" });

  const show = useCallback((next: Safety) => {
    setSafety(next);
    setContacts(next.contacts);
    // Kept on the device, so the call buttons work without a signal.
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(next.contacts));
    } catch {
      // Then they need a connection.
    }
  }, []);
  useEffect(() => {
    api<Safety>("/safety").then(show).catch((err: ApiError) => setError(err.message));
  }, [show]);

  const send = async (path: string, method: string, body?: unknown) => {
    setBusy(true);
    try {
      show(await api<Safety>(`/safety${path}`, method, body));
      return true;
    } catch (err) {
      toast({ type: "error", title: t("Nothing was changed"), message: t((err as Error).message) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Emergency contacts={contacts} />
      <Section title={t("My people")}>
        {error && <p className="mb-3" role="alert">{t(error)}</p>}
        <ul className="divide-y divide-neutral-100">
          {contacts.map((c, i) => (
            <li key={i} className="py-2 flex items-center justify-between gap-3">
              <span>{c.name}<span className="block text-sm text-neutral-500">{c.phone}</span></span>
              {safety && <Button small kind="ghost" busy={busy} onClick={() => send("/contacts", "PUT", { contacts: contacts.filter((_, j) => j !== i) })}>{t("Remove")}</Button>}
            </li>
          ))}
        </ul>
        {safety && contacts.length < 5 && (
          <form className="grid sm:grid-cols-3 gap-3 items-end mt-3" onSubmit={async (e) => { e.preventDefault(); if (await send("/contacts", "PUT", { contacts: [...contacts, person] })) setPerson({ name: "", phone: "" }); }}>
            <Field label={t("Name")} required maxLength={80} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} />
            <Field label={t("Phone number")} type="tel" required maxLength={20} value={person.phone} onChange={(e) => setPerson({ ...person, phone: e.target.value })} />
            <Button type="submit" busy={busy}>{t("Add")}</Button>
          </form>
        )}
      </Section>
      {safety?.checkInsEnabled && (
        <Section title={t("Tell someone if I do not check in")}>
          <p className="text-neutral-600 mb-3">{t("We email your contact if you have not checked in by the time you choose. They must agree first. The email can be late or fail, so do not rely on it alone.")} {t(LIMITS.noContact)}</p>
          <ul className="space-y-3 mb-5">
            {safety.checkIns.map((c) => {
              const open = c.status === "active" || c.status === "awaiting_contact";
              return (
                <li key={c.id} className="border border-neutral-200 rounded-xl p-3">
                  <p className="font-semibold">{c.contactName} · {moment(c.dueAt)}</p>
                  <p>{t(STATUS[c.status] ?? c.status)}</p>
                  {open && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Button small kind="primary" busy={busy} onClick={() => send(`/check-ins/${c.id}/safe`, "POST")}>{t("I am safe")}</Button>
                      <Button small busy={busy} onClick={() => send(`/check-ins/${c.id}/extend`, "POST", { dueAt: new Date(Math.max(Date.parse(c.dueAt), Date.now()) + 3_600_000) })}>{t("One hour more")}</Button>
                      <Button small kind="ghost" busy={busy} onClick={() => send(`/check-ins/${c.id}/cancel`, "POST")}>{t("Cancel")}</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <CheckInForm busy={busy} send={send} />
        </Section>
      )}
    </div>
  );
}

function CheckInForm({ busy, send }: { busy: boolean; send: (path: string, method: string, body?: unknown) => Promise<boolean> }) {
  const { t } = useI18n();
  const [form, setForm] = useState({ contactName: "", contactEmail: "", dueAt: "", note: "" });
  const [place, setPlace] = useState<{ lat: number; lon: number } | null>(null);
  const [message, setMessage] = useState("");
  const set = (changes: Partial<typeof form>) => setForm({ ...form, ...changes });
  const addPlace = (on: boolean) => {
    setMessage("");
    if (!on) return setPlace(null);
    navigator.geolocation.getCurrentPosition(({ coords }) => setPlace({ lat: coords.latitude, lon: coords.longitude }), () => setMessage(t("We could not find where you are. Tell people a landmark near you.")), { timeout: 15_000 });
  };
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await send("/check-ins", "POST", { ...form, ...place, dueAt: new Date(form.dueAt) })) { set({ dueAt: "", note: "" }); setPlace(null); } }}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t("Your contact's name")} required maxLength={80} value={form.contactName} onChange={(e) => set({ contactName: e.target.value })} />
        <Field label={t("Their email")} type="email" required value={form.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} />
        <Field label={t("I will check in by")} hint={t("Between 30 minutes and 7 days from now")} type="datetime-local" required value={form.dueAt} onChange={(e) => set({ dueAt: e.target.value })} />
        <Field label={t("Note for them (optional)")} maxLength={500} value={form.note} onChange={(e) => set({ note: e.target.value })} />
      </div>
      <Check label={t("Include the place where I am now")} hint={t("This does not follow you. They only see it if you are late.")} checked={place !== null} onChange={addPlace} />
      {message && <p role="status">{message}</p>}
      <Button type="submit" kind="primary" busy={busy}>{t("Ask my contact")}</Button>
    </form>
  );
}
