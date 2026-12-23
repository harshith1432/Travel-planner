import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToaster } from "../components/Toaster";
import { Button, Check, Chips, Failure, Field, Loading, NumberField, Section, Select } from "../components/ui";
import { INTERESTS, PACES } from "../content/messages";
import { msg, useI18n } from "../i18n";
import { api } from "../lib/api";
import { whatsApp } from "../lib/links";
import { forgetTrip } from "../lib/offline";
import type { Group, Preferences } from "../lib/types";
import type { TripContext } from "./useTrip";

const ROLES: Record<string, string> = { owner: msg("Made this trip"), editor: msg("Can change the plan"), viewer: msg("Can look and vote") };
const NO_PREFERENCES: Preferences = { interests: [], pace: "Moderate", maxBudget: null, avoidStairs: false, mustSee: "" };

export default function GroupTab(context: TripContext) {
  const { trip, savedAt } = context;
  const { t } = useI18n();
  const { toast } = useToaster();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const url = `/trips/${trip.id}`;

  const load = useCallback(() => {
    setError("");
    api<Group>(`${url}/group`).then(setGroup).catch((err: Error) => setError(err.message));
  }, [url]);
  useEffect(load, [load]);

  const send = async (path: string, method = "POST", body?: unknown) => {
    setBusy(true);
    try {
      const next = await api<Group | { left: true }>(url + path, method, body);
      if ("left" in next) {
        await forgetTrip(trip.id);
        navigate("/dashboard");
      } else setGroup(next);
      return true;
    } catch (err) {
      toast({ type: "error", title: t("Nothing was changed"), message: t((err as Error).message) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Failure message={error} onRetry={load} />;
  if (!group) return <Loading />;
  const props = { ...context, group, send, busy: busy || context.busy, canEdit: trip.role !== "viewer" && !savedAt };
  return (
    <div className="space-y-5">
      <People {...props} />
      <Wishes {...props} />
      <Polls {...props} />
      {props.canEdit && <Sharing {...props} />}
    </div>
  );
}

type Props = TripContext & { group: Group; send: (path: string, method?: string, body?: unknown) => Promise<boolean> };

function People({ trip, group, send, busy, canEdit }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const isOwner = trip.role === "owner";
  return (
    <Section title={t("People")}>
      <ul className="divide-y divide-neutral-100">
        {group.members.map((m) => (
          <li key={m.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
            <span>
              {m.name}{m.id === group.you && ` (${t("you")})`}
              <span className="block text-sm text-neutral-500">{m.isGuest ? t("No account, only shares costs") : t(ROLES[m.role])}</span>
            </span>
            <span className="flex gap-2">
              {isOwner && !m.isGuest && m.role !== "owner" && <Button small busy={busy} onClick={() => send(`/members/${m.id}`, "PATCH", { role: m.role === "editor" ? "viewer" : "editor" })}>{m.role === "editor" ? t("Only let them look") : t("Let them change the plan")}</Button>}
              {m.role !== "owner" && (isOwner || m.id === group.you) && <Button small kind="ghost" busy={busy} onClick={() => send(`/members/${m.id}`, "DELETE")}>{m.id === group.you ? t("Leave this trip") : t("Remove")}</Button>}
            </span>
          </li>
        ))}
      </ul>
      {canEdit && (
        <form className="flex flex-wrap items-end gap-3 mt-4" onSubmit={async (e) => { e.preventDefault(); if (await send("/members", "POST", { name })) setName(""); }}>
          <Field className="flex-1 min-w-48" label={t("Add someone without an account")} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" busy={busy}>{t("Add")}</Button>
        </form>
      )}
    </Section>
  );
}

function Wishes({ group, send, busy, canEdit, change, trip }: Props) {
  const { t } = useI18n();
  const { toast } = useToaster();
  const [prefs, setPrefs] = useState<Preferences>({ ...NO_PREFERENCES, ...group.yourPrefs });
  const [saved, setSaved] = useState(false);
  const { summary } = group;
  const set = (changes: Partial<Preferences>) => {
    setPrefs({ ...prefs, ...changes });
    setSaved(false);
  };
  const apply = async () => {
    try {
      await api(`/trips/${trip.id}/preferences/apply`, "POST");
      if (await change("/replan")) toast({ type: "success", title: t("New plans made from the group's wishes. You can undo this in Plan.") });
    } catch (err) {
      toast({ type: "error", title: t("Nothing was changed"), message: t((err as Error).message) });
    }
  };
  const nameOf = (value: string) => t(INTERESTS.find(([v]) => v === value)?.[1] ?? value);
  return (
    <Section title={t("What everyone wants")}>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setSaved(await send("/preferences", "PUT", prefs)); }}>
        <p className="text-neutral-600">{t("Your answers are private. The others only see totals, without names.")}</p>
        <Chips label={t("What do you like?")} options={INTERESTS.map(([v, text]) => [v, t(text)] as const)} selected={prefs.interests} onToggle={(v) => set({ interests: prefs.interests.includes(v) ? prefs.interests.filter((i) => i !== v) : [...prefs.interests, v] })} />
        <div className="grid sm:grid-cols-3 gap-4">
          <Select label={t("Pace")} value={prefs.pace} onChange={(e) => set({ pace: e.target.value as Preferences["pace"] })} options={PACES.map(([v, text]) => [v, t(text)] as const)} />
          <NumberField label={t("The most you want to spend (₹)")} min={0} value={prefs.maxBudget} onValue={(maxBudget) => set({ maxBudget })} />
          <Field label={t("One place you must see")} maxLength={80} value={prefs.mustSee} onChange={(e) => set({ mustSee: e.target.value })} />
        </div>
        <Check label={t("Avoid places with many steps")} checked={prefs.avoidStairs} onChange={(avoidStairs) => set({ avoidStairs })} />
        <Button type="submit" busy={busy}>{saved ? t("Saved") : t("Save my answers")}</Button>
      </form>
      <div className="mt-5 pt-5 border-t border-neutral-200">
        <h3 className="font-semibold">{t("{n} of {total} have answered", { n: summary.answered, total: group.members.filter((m) => !m.isGuest).length })}</h3>
        {summary.interests.length > 0 && <p>{summary.interests.map((i) => `${nameOf(i.name)} (${i.votes})`).join(", ")}</p>}
        {summary.fitsBudget && <p>{t("At the lowest prices, this plan fits the limit of {yes} of {of} people.", { yes: summary.fitsBudget.yes, of: summary.fitsBudget.of })}</p>}
        <p className="text-sm text-neutral-500">{t("Whether the plan fits people's limits is shown once three people have given one.")}</p>
        {canEdit && summary.answered > 0 && <Button className="mt-3" busy={busy} onClick={apply}>{t("Make new plans from these wishes")}</Button>}
      </div>
    </Section>
  );
}

function Polls({ group, send, busy, canEdit }: Props) {
  const { t } = useI18n();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("");
  return (
    <Section title={t("Votes")}>
      {!group.polls.length && <p className="text-neutral-600">{t("Nothing yet.")}</p>}
      <ul className="space-y-4">
        {group.polls.map((poll) => (
          <li key={poll.id} className="border border-neutral-200 rounded-xl p-3">
            <p className="font-semibold mb-2">{poll.question}{poll.isClosed && ` (${t("closed")})`}</p>
            <div className="flex flex-wrap gap-2">
              {poll.options.map((o, i) => (
                <button key={i} type="button" className={`chip ${poll.yourVote === i ? "active" : ""}`} aria-pressed={poll.yourVote === i} disabled={busy || poll.isClosed} onClick={() => send(`/polls/${poll.id}/vote`, "PUT", { option: i })}>
                  {o.text} · {o.votes}
                </button>
              ))}
            </div>
            {canEdit && (
              <p className="text-sm mt-2">
                {!poll.isClosed && <button type="button" className="underline p-1" disabled={busy} onClick={() => send(`/polls/${poll.id}/close`)}>{t("Close the vote")}</button>}
                <button type="button" className="underline p-1 text-danger-600" disabled={busy} onClick={() => send(`/polls/${poll.id}`, "DELETE")}>{t("Delete")}</button>
              </p>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form
          className="space-y-3 mt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await send("/polls", "POST", { question, options: options.split("\n").map((o) => o.trim()).filter(Boolean) })) {
              setQuestion("");
              setOptions("");
            }
          }}
        >
          <Field label={t("Ask the group")} required maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} />
          <div>
            <label className="label" htmlFor="poll-options">{t("Options, one on each line")}</label>
            <textarea id="poll-options" className="input" rows={3} required value={options} onChange={(e) => setOptions(e.target.value)} />
          </div>
          <Button type="submit" busy={busy}>{t("Start a vote")}</Button>
        </form>
      )}
    </Section>
  );
}

function Sharing({ trip, group, send, busy }: Props) {
  const { t, date } = useI18n();
  const { toast } = useToaster();
  const address = (link: Group["links"][number]) => `${location.origin}/${link.kind === "view" ? "shared" : "invite"}/${link.token}`;
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast({ type: "success", title: t("Link copied") })).catch(() => toast({ type: "error", title: t("Copying did not work. Select the link and copy it.") }));
  return (
    <Section title={t("Share")}>
      <p className="text-neutral-600 mb-3">{t("Anyone with a read-only link can see your days, times and places, but not money, bookings, needs or names. Think about who should know where you are.")}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        <Button busy={busy} onClick={() => send("/links", "POST", { kind: "view" })}>{t("Make a read-only link")}</Button>
        {trip.role === "owner" && <Button busy={busy} onClick={() => send("/links", "POST", { kind: "invite", role: "editor" })}>{t("Invite people to join")}</Button>}
      </div>
      <ul className="space-y-3">
        {group.links.map((link) => (
          <li key={link.id} className="border border-neutral-200 rounded-xl p-3">
            <p className="font-semibold">{link.kind === "view" ? t("Read-only link") : t("Invitation to join")} · <span className="font-normal text-neutral-600">{t("works until {date}", { date: date(link.expiresAt.slice(0, 10)) })}</span></p>
            <p className="text-sm break-all select-all">{address(link)}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <Button small onClick={() => copy(address(link))}>{t("Copy")}</Button>
              <a className="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer" href={whatsApp(`${link.kind === "view" ? t("Our trip to {place}", { place: trip.destination }) : t("Join our trip to {place}", { place: trip.destination })}: ${address(link)}`)}>WhatsApp</a>
              <Button small kind="ghost" busy={busy} onClick={() => send(`/links/${link.id}`, "DELETE")}>{t("Turn off")}</Button>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
