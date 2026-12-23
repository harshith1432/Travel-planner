import { useCallback, useEffect, useState } from "react";
import { Button, Check, Failure, Field, Loading, Modal, NumberField, Section, Select } from "../components/ui";
import { useToaster } from "../components/Toaster";
import { EXPENSE_CATEGORIES } from "../content/messages";
import { useI18n } from "../i18n";
import { api, ApiError } from "../lib/api";
import { queuedExpenses, queueExpense, savedMoney, saveMoney, unqueueExpense, type QueuedExpense } from "../lib/offline";
import type { Expense, Money } from "../lib/types";
import type { TripContext } from "./useTrip";

const newId = () => crypto.randomUUID();
const labelOf = (category: string) => EXPENSE_CATEGORIES.find(([value]) => value === category)?.[1] ?? category;

export default function SpendingTab({ trip }: TripContext) {
  const { t, paise, rupees, moment } = useI18n();
  const { toast } = useToaster();
  const [money, setMoney] = useState<Money | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<QueuedExpense[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const url = `/trips/${trip.id}`;
  const canEdit = trip.role !== "viewer";

  const show = useCallback((next: Money) => {
    setMoney(next);
    setSavedAt(null);
    void saveMoney(trip.id, next);
  }, [trip.id]);

  const load = useCallback(async () => {
    setError("");
    try {
      // Expenses written down without a signal go first. Their ids stop them from being stored twice.
      for (const item of await queuedExpenses(trip.id)) {
        try {
          await api(`${url}/expenses`, "POST", item.body);
        } catch (err) {
          if ((err as ApiError).isOffline) throw err;
          toast({ type: "error", title: t("“{title}” could not be saved", { title: String(item.body.title) }), message: t((err as Error).message), duration: 0 });
          continue;
        }
        await unqueueExpense(item.id);
      }
      show(await api<Money>(`${url}/money`));
    } catch (err) {
      const saved = (err as ApiError).isOffline ? await savedMoney(trip.id) : undefined;
      if (!saved) return setError((err as Error).message);
      setMoney(saved.value);
      setSavedAt(saved.savedAt);
    } finally {
      setWaiting(await queuedExpenses(trip.id));
    }
  }, [trip.id, url, show, t, toast]);

  useEffect(() => {
    void load();
    const online = () => void load();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [load]);

  const send = async (path: string, method: string, body?: unknown) => {
    setBusy(true);
    try {
      show(await api<Money>(url + path, method, body));
      return true;
    } catch (err) {
      toast({ type: "error", title: t("Nothing was changed"), message: t((err as Error).message) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveExpense = async (body: Record<string, unknown> & { id: string }) => {
    setBusy(true);
    const isNew = editing === "new";
    try {
      show(await api<Money>(isNew ? `${url}/expenses` : `${url}/expenses/${body.id}`, isNew ? "POST" : "PUT", body));
      setEditing(null);
    } catch (err) {
      if (isNew && (err as ApiError).isOffline) {
        try {
          await queueExpense({ id: body.id, tripId: trip.id, body });
          setWaiting(await queuedExpenses(trip.id));
          setEditing(null);
          toast({ type: "info", title: t("Saved on this device"), message: t("It is sent when you open this page with a connection.") });
          return;
        } catch {
          // Fall through to the error below.
        }
      }
      toast({ type: "error", title: t("The expense was not saved"), message: t((err as Error).message) });
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Failure message={error} onRetry={load} />;
  if (!money) return <Loading />;
  const nameOf = (id: string | null) => money.members.find((m) => m.id === id)?.name ?? "";
  const total = money.expenses.reduce((sum, e) => sum + e.amount, 0);
  const byCategory = [...money.expenses.reduce((map, e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const isGroup = money.members.length > 1;
  return (
    <div className="space-y-5">
      {savedAt && <p className="card p-3 bg-warning-50" role="status">{t("You are offline. This was saved on {time}. You can still add expenses.", { time: moment(savedAt) })}</p>}
      <Section title={t("Spent so far")} action={canEdit && <Button kind="primary" onClick={() => setEditing("new")}>{t("Add an expense")}</Button>}>
        <p className="font-display text-2xl font-semibold">{rupees(total)}</p>
        <p className="text-neutral-600">{t("Budget: {amount}", { amount: rupees(trip.totalBudget) })}{total > trip.totalBudget && <strong className="text-danger-600"> · {t("{amount} over", { amount: rupees(total - trip.totalBudget) })}</strong>}</p>
        {byCategory.length > 0 && <ul className="mt-3 text-sm flex flex-wrap gap-x-5 gap-y-1">{byCategory.map(([category, amount]) => <li key={category}>{t(labelOf(category))}: <strong>{rupees(amount)}</strong></li>)}</ul>}
      </Section>

      {isGroup && (
        <Section title={t("Who owes whom")}>
          <ul className="space-y-1 mb-4">
            {money.members.filter((m) => m.active || m.balancePaise !== 0).map((m) => (
              <li key={m.id} className="flex justify-between gap-3">
                <span>{m.name}</span>
                <span className={m.balancePaise > 0 ? "text-success-600" : m.balancePaise < 0 ? "text-danger-600" : "text-neutral-500"}>{m.balancePaise > 0 ? t("gets back {amount}", { amount: paise(m.balancePaise) }) : m.balancePaise < 0 ? t("owes {amount}", { amount: paise(-m.balancePaise) }) : t("settled")}</span>
              </li>
            ))}
          </ul>
          {money.suggestedPayments.length > 0 && (
            <>
              <h3 className="font-semibold mb-1">{t("Easiest way to settle")}</h3>
              <p className="text-sm text-neutral-600 mb-2">{t("Pay in your own UPI app or in cash, then mark it here. We never move money.")}</p>
              <ul className="space-y-2">
                {money.suggestedPayments.map((p) => (
                  <li key={p.fromId + p.toId} className="flex flex-wrap items-center justify-between gap-2 border border-neutral-200 rounded-xl p-3">
                    <span>{t("{from} pays {to} {amount}", { from: nameOf(p.fromId), to: nameOf(p.toId), amount: paise(p.amountPaise) })}</span>
                    {canEdit && !savedAt && <Button small busy={busy} onClick={() => send("/settlements", "POST", p)}>{t("Mark as paid")}</Button>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      )}

      <Section title={t("All expenses")}>
        {!money.expenses.length && !waiting.length && <p className="text-neutral-600">{t("Nothing yet.")}</p>}
        <ul className="divide-y divide-neutral-100">
          {waiting.map((e) => <li key={e.id} className="py-3 flex justify-between gap-3"><span>{String(e.body.title)}<span className="block text-sm text-warning-600">{t("Waiting for a connection")}</span></span><strong>{rupees(Number(e.body.amount))}</strong></li>)}
          {money.expenses.map((e) => (
            <li key={e.id} className="py-3 flex justify-between gap-3">
              <span>
                {e.title}
                <span className="block text-sm text-neutral-500">{t(labelOf(e.category))} · {moment(e.timestamp)}{isGroup && e.paidById && ` · ${t("{name} paid, split between {n}", { name: nameOf(e.paidById), n: e.shares.length })}`}</span>
                {e.note && <span className="block text-sm">{e.note}</span>}
              </span>
              <span className="text-right flex-shrink-0">
                <strong>{paise(Math.round(e.amount * 100))}</strong>
                {canEdit && !savedAt && (
                  <span className="block text-sm">
                    <button type="button" className="underline p-1" onClick={() => setEditing(e)} aria-label={t("Edit {title}", { title: e.title })}>{t("Edit")}</button>
                    <button type="button" className="underline p-1 text-danger-600" disabled={busy} onClick={() => send(`/expenses/${e.id}`, "DELETE")} aria-label={t("Delete {title}", { title: e.title })}>{t("Delete")}</button>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        {money.settlements.length > 0 && (
          <>
            <h3 className="font-semibold mt-4">{t("Paid back")}</h3>
            <ul>
              {money.settlements.map((s) => (
                <li key={s.id} className="py-1 flex justify-between gap-3">
                  <span>{t("{from} paid {to} {amount}", { from: nameOf(s.fromId), to: nameOf(s.toId), amount: paise(s.amountPaise) })}</span>
                  {canEdit && !savedAt && <button type="button" className="underline text-sm p-1" disabled={busy} onClick={() => send(`/settlements/${s.id}`, "DELETE")}>{t("Undo")}</button>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
      {editing && <ExpenseDialog expense={editing === "new" ? null : editing} members={money.members} busy={busy} onSave={saveExpense} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ExpenseDialog({ expense, members, busy, onSave, onClose }: { expense: Expense | null; members: Money["members"]; busy: boolean; onSave: (body: Record<string, unknown> & { id: string }) => void; onClose: () => void }) {
  const { t, paise } = useI18n();
  const involved = new Set([expense?.paidById, ...(expense?.shares.map((s) => s.memberId) ?? [])]);
  const people = members.filter((m) => m.active || involved.has(m.id));
  const [id] = useState(() => expense?.id ?? newId());
  const [title, setTitle] = useState(expense?.title ?? "");
  const [amount, setAmount] = useState<number | null>(expense?.amount ?? null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES.some(([v]) => v === expense?.category) ? expense!.category : "Food");
  const [paidById, setPaidById] = useState(expense?.paidById ?? people[0].id);
  const [note, setNote] = useState(expense?.note ?? "");
  const [sharing, setSharing] = useState<string[]>(expense?.shares.length ? expense.shares.map((s) => s.memberId) : people.map((m) => m.id));
  const amounts = expense?.shares.map((s) => s.amountPaise) ?? [];
  const [uneven, setUneven] = useState(amounts.length > 1 && Math.max(...amounts) - Math.min(...amounts) > 1);
  const [parts, setParts] = useState<Record<string, number | null>>(Object.fromEntries(expense?.shares.map((s) => [s.memberId, s.amountPaise / 100]) ?? []));
  const total = Math.round((amount ?? 0) * 100);
  const left = total - sharing.reduce((sum, memberId) => sum + Math.round((parts[memberId] ?? 0) * 100), 0);
  return (
    <Modal title={expense ? t("Edit expense") : t("Add an expense")} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id, title, amount, category, paidById, note: note.trim() || null, timestamp: expense?.timestamp ?? new Date().toISOString(),
            split: sharing.map((memberId) => (uneven ? { memberId, amountPaise: Math.round((parts[memberId] ?? 0) * 100) } : { memberId })),
          });
        }}
      >
        <Field label={t("What was it for?")} required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label={t("Amount (₹)")} required min={0.01} max={10000000} step="0.01" value={amount} onValue={setAmount} />
          <Select label={t("Kind")} value={category} onChange={(e) => setCategory(e.target.value)} options={EXPENSE_CATEGORIES.map(([v, text]) => [v, t(text)] as const)} />
        </div>
        {people.length > 1 && (
          <>
            <Select label={t("Who paid?")} value={paidById} onChange={(e) => setPaidById(e.target.value)} options={people.map((m) => [m.id, m.name] as const)} />
            <fieldset>
              <legend className="label">{t("Who shares it?")}</legend>
              {people.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3">
                  <Check label={m.name} checked={sharing.includes(m.id)} onChange={(on) => setSharing(on ? [...sharing, m.id] : sharing.filter((x) => x !== m.id))} />
                  {uneven && sharing.includes(m.id) && <NumberField className="w-32" label={t("Share of {name} (₹)", { name: m.name })} min={0} step="0.01" value={parts[m.id] ?? null} onValue={(value) => setParts({ ...parts, [m.id]: value })} />}
                </div>
              ))}
            </fieldset>
            <Check label={t("Not everyone pays the same")} checked={uneven} onChange={setUneven} />
            {uneven && left !== 0 && <p className="error-text" role="status">{left > 0 ? t("{amount} still to share out", { amount: paise(left) }) : t("The shares are {amount} too much", { amount: paise(-left) })}</p>}
          </>
        )}
        <Field label={t("Note (optional)")} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" kind="primary" busy={busy} disabled={!sharing.length || (uneven && left !== 0)}>{t("Save")}</Button>
      </form>
    </Modal>
  );
}
