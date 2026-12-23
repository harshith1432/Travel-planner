import { useI18n } from "../i18n";

export default function Privacy() {
  const { t } = useI18n();
  const items = [
    [t("What we store"), t("Your name, email, a one-way code made from your password, your trips, expenses, comfort settings, the phone numbers and emails of contacts you add, and what you report about places.")],
    [t("Who can see it"), t("People you invite to a trip see its plan, costs and names. People with a read-only link see only the days and places. Your group answers are shown only as totals.")],
    [t("Google Gemini"), t("If the site uses Gemini, it receives the words you type to describe a trip, and your destination, dates, budget and choices, so it can pick places. It does not receive your name, email or contacts.")],
    [t("Other services"), t("Our server asks Open-Meteo for the weather and Wikidata for places. Your browser loads map pictures from OpenStreetMap, which then sees your internet address.")],
    [t("Your location"), t("We ask only when you press a button. It is stored only if you add it to a check-in. We never follow you.")],
    [t("On your device"), t("Trips you open are saved on this device so they work without a signal. Signing out removes them.")],
    [t("Cookies"), t("One cookie keeps you signed in, and one stops other websites from acting in your name. There are no advertising or tracking cookies.")],
    [t("Leaving"), t("You can download or delete everything on the Account page at any time.")],
  ];
  return (
    <article className="max-w-3xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">{t("Privacy")}</h1>
      {items.map(([title, body]) => (
        <section key={title}>
          <h2 className="font-display font-semibold text-lg">{title}</h2>
          <p>{body}</p>
        </section>
      ))}
    </article>
  );
}
