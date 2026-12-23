import { useState, type FormEvent } from "react";
import { ArrowRight, BadgeCheck, CalendarCheck, Check, HandCoins, Languages, ListChecks, LockKeyhole, MapPinned, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CoverPhoto, PlacePhoto } from "../components/Photo";
import { COSTS } from "../content/messages";
import { DESTINATIONS } from "../content/destinations";
import { PHOTOS } from "../content/photos";
import { SAMPLE_COSTS, SAMPLE_DAY } from "../content/sample";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { DayStops } from "../trip/DayList";

const PLACES = Object.keys(PHOTOS).filter((id) => !id.startsWith("cover-")).length;
const planPath = (to = "") => `/trips/new${to && `?to=${encodeURIComponent(to)}`}`;

export default function Landing() {
  const { t, range, rupees } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [where, setWhere] = useState("");
  // New visitors make an account first, and then land on the form with their destination filled in.
  const start = (to?: string) => (user ? { to: planPath(to) } : { to: "/signup", state: { from: planPath(to) } });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const { to, ...options } = start(where.trim());
    navigate(to, options);
  };

  const steps = [
    { icon: Search, title: t("Tell us about your trip"), body: t("Pick a place, your days, your people and your budget. You can also write one sentence in English, Hindi or Hinglish.") },
    { icon: ListChecks, title: t("Compare five plans"), body: t("Each plan has times, photos, travel between stops and a cost range. Problems such as closed days are shown.") },
    { icon: MapPinned, title: t("Change it and go"), body: t("Swap, move or lock any stop. Share the plan, print it, or open it on your phone without a signal.") },
  ];
  const uses = [
    { photo: "uda-citypalace", title: t("Before you go"), items: [t("Opening hours, closed days and holidays"), t("Shorter walks, fewer stairs, rest breaks and food rules"), t("Your train or bus ticket, with a Plan B if it is waitlisted")] },
    { photo: "var-dashashwamedh", title: t("While you travel"), items: [t("Your next stop, with directions"), t("Weather warnings for outdoor stops"), t("Helplines, and Hindi phrases with sound")] },
    { photo: "goa-palolem", title: t("With family and friends"), items: [t("Invite people and vote on choices"), t("Split costs and see who owes whom"), t("A read-only link for people at home")] },
  ];
  const promises = [
    { icon: BadgeCheck, title: t("Real places only"), body: t("Places come from our own list or from Wikidata. If we find nothing reliable, we say so and make no plan.") },
    { icon: CalendarCheck, title: t("We tell you what is not certain"), body: t("Most hours and prices are marked “usually” or “estimate”. Check them before you go.") },
    { icon: HandCoins, title: t("We sell nothing"), body: t("No tickets, no rooms and no payments. Links open other companies' sites.") },
    { icon: LockKeyhole, title: t("Your data stays yours"), body: t("No advertising or tracking cookies. You can download or delete everything at any time.") },
  ];
  const questions = [
    [t("Which places can I plan?"), t("We have our own lists for {n} destinations. For other places in India we look on Wikidata, where hours and prices are often missing.", { n: DESTINATIONS.length })],
    [t("Can I book hotels or trains here?"), t("No. You see links to other sites, such as IRCTC for trains, and you can note what you have booked.")],
    [t("How sure are the costs?"), t("They are a range from low to high for the whole group. You can type in real prices as you find them.")],
    [t("Does it work without internet?"), t("Trips you have opened stay on your device, and you can read them there. You need a connection to change the plan.")],
  ];
  const highest = Math.max(...SAMPLE_COSTS.lines.map(([, , high]) => high));

  return (
    <>
      <section className="relative isolate bg-primary-950 flex items-end min-h-[min(48rem,100svh)]">
        <CoverPhoto destination="Jaipur" eager className="absolute inset-0 w-full h-full -z-20" />
        <div className="shade absolute inset-0 -z-10" />
        {/* Keeps the menu readable against the sky. */}
        <div className="absolute inset-x-0 top-0 h-48 -z-10 bg-gradient-to-b from-primary-950/80 to-transparent" />
        <div className="container-page on-photo pt-40 pb-12 sm:pb-20">
          <h1 className="on-photo font-display text-fluid-3xl font-semibold leading-none max-w-4xl text-balance">{t("Plan a trip in India that fits your days and your budget")}</h1>
          <p className="text-lg sm:text-xl mt-5 max-w-2xl">{t("Tell us where, when and how much. You get a day-by-day plan that you can change, share and take with you.")}</p>
          <form onSubmit={submit} className="mt-8 max-w-2xl bg-white rounded-2xl p-2 flex flex-col sm:flex-row gap-2">
            <label htmlFor="where" className="sr-only">{t("Where do you want to go?")}</label>
            <input id="where" list="destinations" maxLength={80} value={where} onChange={(e) => setWhere(e.target.value)} placeholder={t("Where do you want to go?")} className="input border-transparent sm:text-lg flex-1 min-w-0" />
            <datalist id="destinations">{DESTINATIONS.map((d) => <option key={d.key} value={d.name} />)}</datalist>
            <button type="submit" className="btn btn-accent btn-lg">{t("Plan my trip")}<ArrowRight className="w-5 h-5" aria-hidden="true" /></button>
          </form>
        </div>
      </section>

      <section id="destinations" className="container-page py-16 sm:py-24">
        <h2 className="font-display text-fluid-2xl font-semibold text-balance">{t("Start with a place you love")}</h2>
        <p className="text-lg text-neutral-600 mt-2 mb-8 max-w-2xl">{t("Plans with photos of {places} places in {n} destinations.", { places: PLACES, n: DESTINATIONS.length })}</p>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {DESTINATIONS.map((d, i) => (
            <li key={d.key} className={i === 0 ? "col-span-2 lg:row-span-2" : i >= DESTINATIONS.length - 2 ? "lg:col-span-2" : ""}>
              <Link {...start(d.name)} className={`card-link relative isolate block h-full rounded-2xl overflow-hidden ${i === 0 ? "min-h-72" : "min-h-52 sm:min-h-60"}`}>
                <CoverPhoto destination={d.name} className="zoom absolute inset-0 w-full h-full -z-20" />
                <span className="shade absolute inset-0 -z-10" />
                <span className="on-photo absolute bottom-0 p-4 sm:p-5">
                  <span className={`block font-display font-semibold leading-tight ${i === 0 ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"}`}>{d.name}</span>
                  <span className="block text-sm mt-1">{d.sights.join(", ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="bg-primary-50">
        <div className="container-page py-16 sm:py-24">
          <h2 className="font-display text-fluid-2xl font-semibold mb-10">{t("How to use it")}</h2>
          <ol className="grid md:grid-cols-3 gap-10">
            {steps.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <span className="w-14 h-14 rounded-2xl bg-primary-600 text-white flex items-center justify-center mb-5"><Icon className="w-7 h-7" aria-hidden="true" /></span>
                <h3 className="font-display font-semibold text-2xl mb-2">{title}</h3>
                <p className="text-neutral-600">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-16 sm:py-24">
        <h2 className="font-display text-fluid-2xl font-semibold text-balance">{t("See what you get")}</h2>
        <p className="text-lg text-neutral-600 mt-2 mb-8 max-w-2xl">{t("This is the first day of a plan that Travel Saathi made: 3 days in Jaipur for 4 people from Delhi.")}</p>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_24rem] gap-8 lg:gap-12 items-start">
          <DayStops day={SAMPLE_DAY} near="Jaipur" />
          <div className="card p-6">
            <h3 className="font-display font-semibold text-xl">{t("What this trip is likely to cost")}</h3>
            <p className="font-display text-4xl font-semibold text-neutral-900 mt-3">{range(SAMPLE_COSTS.low, SAMPLE_COSTS.high)}</p>
            <p className="text-success-600 font-semibold flex items-center gap-2 mt-1"><Check className="w-5 h-5" aria-hidden="true" />{t("Fits your budget of {amount}", { amount: rupees(SAMPLE_COSTS.budget) })}</p>
            <ul className="mt-5 space-y-3">
              {SAMPLE_COSTS.lines.map(([category, low, high]) => (
                <li key={category} className="text-sm">
                  <span className="flex justify-between gap-3"><span>{t(COSTS[category])}</span><span className="whitespace-nowrap text-neutral-900">{range(low, high)}</span></span>
                  <span className="block h-1.5 rounded-full bg-neutral-100 mt-1.5" aria-hidden="true"><span className="block h-full rounded-full bg-primary-500" style={{ width: `${(high / highest) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-neutral-500 mt-5">{t("These amounts are estimates for the whole group.")}</p>
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-neutral-100">
        <div className="container-page py-16 sm:py-24">
          <h2 className="font-display text-fluid-2xl font-semibold mb-10 text-balance">{t("Useful from the first idea to the way home")}</h2>
          <div className="grid md:grid-cols-3 gap-10 md:gap-8">
            {uses.map(({ photo, title, items }) => (
              <div key={title}>
                <PlacePhoto id={photo} className="w-full h-60 rounded-2xl mb-5" />
                <h3 className="font-display font-semibold text-2xl mb-3">{title}</h3>
                <ul className="space-y-2.5">{items.map((text) => <li key={text} className="flex gap-3"><Check className="w-5 h-5 mt-0.5 text-primary-600 flex-shrink-0" aria-hidden="true" />{text}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-primary-900 text-primary-100">
        <div className="container-page py-16 sm:py-24 grid lg:grid-cols-[1fr_2fr] gap-10">
          <h2 className="on-photo font-display text-fluid-2xl font-semibold text-balance">{t("Honest, so you can trust the plan")}</h2>
          <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-9">
            {promises.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon className="w-8 h-8 text-accent-400 mb-3" aria-hidden="true" />
                <h3 className="on-photo font-display font-semibold text-xl mb-1">{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-16 sm:py-24 grid lg:grid-cols-[1fr_2fr] gap-8 lg:gap-10">
        <div>
          <h2 className="font-display text-fluid-2xl font-semibold text-balance">{t("Questions people ask")}</h2>
          <p className="flex items-center gap-2 mt-4 text-neutral-600"><Languages className="w-5 h-5 text-primary-600" aria-hidden="true" />{t("English and Hindi")}</p>
        </div>
        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {questions.map(([question, answer]) => (
            <details key={question} className="group">
              <summary className="cursor-pointer py-5 font-semibold text-lg text-neutral-900 flex justify-between gap-4 list-none [&::-webkit-details-marker]:hidden">{question}<ArrowRight className="w-5 h-5 mt-1 flex-shrink-0 text-primary-600 rotate-90 group-open:-rotate-90" aria-hidden="true" /></summary>
              <p className="pb-6 max-w-2xl text-neutral-600">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="relative isolate">
        <CoverPhoto destination="Hampi" className="absolute inset-0 w-full h-full -z-20" />
        <div className="shade absolute inset-0 -z-10" />
        <div className="container-page on-photo pt-48 pb-14 sm:pt-64 sm:pb-20 flex flex-wrap items-end justify-between gap-6">
          <h2 className="on-photo font-display text-fluid-2xl font-semibold max-w-xl text-balance">{t("Where will you go next?")}</h2>
          <Link {...start()} className="btn btn-accent btn-lg">{t("Plan my trip")}<ArrowRight className="w-5 h-5" aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
