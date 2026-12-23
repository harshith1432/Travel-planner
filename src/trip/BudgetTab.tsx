import { useState } from "react";
import { BASES, COSTS, STAYS } from "../content/messages";
import { Button, Field, NumberField, Outside, Section, Select } from "../components/ui";
import { useI18n } from "../i18n";
import { staySearch } from "../lib/links";
import type { TripContext } from "./useTrip";

export default function BudgetTab({ trip, canEdit, change, busy }: TripContext) {
  const { t, rupees, range } = useI18n();
  const { costs, stay } = trip;
  const [tier, setTier] = useState<string>(stay?.tier ?? "budget");
  const [name, setName] = useState(stay?.name ?? "");
  const [price, setPrice] = useState<number | null>(stay?.isActualPrice ? stay.low : null);
  const status = { within: t("Fits your budget of {amount}", { amount: rupees(costs.budget) }), tight: t("May go over your budget of {amount}", { amount: rupees(costs.budget) }), over: t("Over your budget of {amount}, even at the lowest prices", { amount: rupees(costs.budget) }) }[costs.status];
  return (
    <div className="space-y-5">
      <Section title={t("What this trip is likely to cost")}>
        <p className="font-display text-2xl font-semibold">{range(costs.low, costs.high)}</p>
        <p className="text-neutral-600">{t("For {n} people together. {amount} per person.", { n: trip.travelersCount, amount: range(costs.perPersonLow, costs.perPersonHigh) })}</p>
        <p className={`mt-2 font-semibold ${costs.status === "over" ? "text-danger-600" : costs.status === "tight" ? "text-warning-600" : "text-success-600"}`}>{status}</p>
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left">
            <caption className="sr-only">{t("Cost by kind")}</caption>
            <thead className="text-sm text-neutral-500">
              <tr><th scope="col" className="py-2 font-medium">{t("For")}</th><th scope="col" className="py-2 font-medium">{t("Amount")}</th><th scope="col" className="py-2 font-medium">{t("Based on")}</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {costs.lines.map((line) => (
                <tr key={line.category}>
                  <th scope="row" className="py-2 pr-3 font-normal">
                    {t(COSTS[line.category])}
                    {line.category === "stay" && <span className="block text-sm text-neutral-500">{t(STAYS[line.detail.tier])} · {t("Rooms: {rooms}, nights: {nights}", { rooms: line.detail.rooms, nights: line.detail.nights })}</span>}
                    {line.category === "intercity" && line.detail.km && <span className="block text-sm text-neutral-500">{t("bus, sleeper or AC train, about {n} km each way", { n: line.detail.km })}</span>}
                  </th>
                  <td className="py-2 pr-3 whitespace-nowrap">{range(line.low, line.high)}</td>
                  <td className="py-2 text-sm text-neutral-600">{t(BASES[line.basis])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {costs.unknownPrices > 0 && <p className="text-sm text-neutral-600 mt-3">{t("We do not know the ticket price of {n} stops. The higher total adds ₹100 per person for each.", { n: costs.unknownPrices })}</p>}
      </Section>

      <Section title={t("Ways to spend less")}>
        {!trip.savings.length ? <p className="text-neutral-600">{t("We found no real saving in this plan.")}</p> : (
          <ul className="space-y-3">
            {trip.savings.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 rounded-xl p-3">
                <span>
                  {s.kind === "stay" ? t("{to} instead of {from}", { to: t(STAYS[s.to]), from: t(STAYS[s.from]) }) : t("{to} instead of {from}", { to: s.to, from: s.from })}
                  <span className="block text-sm text-success-600 font-semibold">{s.kind === "stay" ? t("Saves about {amount} (estimate)", { amount: rupees(s.amount) }) : t("Saves {amount}", { amount: rupees(s.amount) })}</span>
                </span>
                {canEdit && <Button small busy={busy} onClick={() => change("/savings", "POST", { savingId: s.id })}>{t("Use this")}</Button>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!trip.hasStay && trip.durationDays > 1 && (
        <Section title={t("Your stay")} action={<Outside href={staySearch(trip)}>{t("Look for rooms on Booking.com")}</Outside>}>
          {canEdit ? (
            <form className="grid sm:grid-cols-3 gap-4 items-end" onSubmit={(e) => { e.preventDefault(); void change("", "PATCH", { stay: { tier, name: name.trim() || null, pricePerNight: price } }); }}>
              <Select label={t("Kind")} value={tier} onChange={(e) => setTier(e.target.value)} options={Object.entries(STAYS).map(([v, text]) => [v, t(text)] as const)} />
              <Field label={t("Name, if you have chosen one")} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
              <NumberField label={t("Real price per room and night (₹)")} min={0} value={price} onValue={setPrice} />
              <Button type="submit" busy={busy}>{t("Save")}</Button>
            </form>
          ) : <p>{stay ? `${t(STAYS[stay.tier])}${stay.name ? `: ${stay.name}` : ""}` : t("Not chosen")}</p>}
        </Section>
      )}
    </div>
  );
}
