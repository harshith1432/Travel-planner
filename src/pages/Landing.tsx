import { CalendarCheck, Languages, ShieldCheck, Users, Wallet, WifiOff } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";

export default function Landing() {
  const { t } = useI18n();
  const { user } = useAuth();
  const start = user ? "/trips/new" : "/signup";
  const points = [
    { icon: CalendarCheck, title: t("A plan that can really work"), body: t("Every plan is checked for opening hours, closed days, travel time and your arrival. You see what is not certain.") },
    { icon: Wallet, title: t("An honest budget"), body: t("Costs are shown as a range for the whole group, and you can see which prices are estimates.") },
    { icon: Users, title: t("Plan and pay together"), body: t("Invite your group, vote on choices and split costs without arguments.") },
    { icon: ShieldCheck, title: t("Made for families"), body: t("Set a longest walk, avoid stairs, add rest breaks and food rules.") },
    { icon: WifiOff, title: t("Works without a signal"), body: t("Trips you have opened stay on your phone. You can also print them.") },
    { icon: Languages, title: t("English and Hindi"), body: t("Describe your trip in English, Hindi or Hinglish.") },
  ];
  return (
    <div className="space-y-12">
      <section className="py-10 sm:py-16 max-w-3xl">
        <h1 className="font-display text-fluid-2xl font-semibold leading-tight mb-4 text-balance">{t("Plan a trip in India that fits your days and your budget")}</h1>
        <p className="text-lg text-neutral-600 mb-8">{t("Tell us where, when and how much. You get a day-by-day plan that you can change, share and take with you.")}</p>
        <div className="flex flex-wrap gap-3">
          <Link to={start} className="btn btn-primary btn-lg">{t("Plan my trip")}</Link>
          <Link to={user ? "/dashboard" : "/login"} className="btn btn-secondary btn-lg">{user ? t("My trips") : t("Sign in")}</Link>
        </div>
      </section>
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label={t("What you can do")}>
        {points.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card p-5">
            <Icon className="w-7 h-7 text-primary-600 mb-3" aria-hidden="true" />
            <h2 className="font-display font-semibold text-lg mb-1">{title}</h2>
            <p className="text-neutral-600">{body}</p>
          </div>
        ))}
      </section>
      <section className="card p-6">
        <h2 className="font-display font-semibold text-xl mb-2">{t("What we do not do")}</h2>
        <p className="text-neutral-600">{t("Travel Saathi does not sell tickets or rooms and does not take payments. Links open other companies' sites. Place details come from our own list or from Wikidata, so check them before you go.")}</p>
      </section>
    </div>
  );
}
