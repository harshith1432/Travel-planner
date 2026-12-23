import { isDate } from "../../shared/dates.js";
import {
  CHECK_IN_STATUSES, DIETS, EXPENSE_CATEGORIES, HOTELS, INTERESTS, MEALS, MODES, PACES, PLACE_FACTS, PLANS, ROLES, STAYS, STYLES, TICKET_STATUSES, WAKE_TIMES,
} from "../../src/content/messages.js";
import { translate, type Language, type Values } from "../../src/i18n/translate.js";
import { fromJson, prisma } from "../db.js";
import { placeNames } from "../places/index.js";
import type { GeneratedPlan } from "../planning/types.js";
import { comfortOf, type LegTimes } from "../trips/inputs.js";
import { readStay } from "../trips/service.js";
import { PdfWriter } from "./pdf.js";

/** Everything stored about the user, without the password hash or other people's private answers. */
async function readAccount(userId: string) {
  const [user, trips, memberships, checkIns, placeFacts] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, omit: { passwordHash: true }, include: { safety: true } }),
    prisma.trip.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        days: { orderBy: { dayNumber: "asc" }, include: { activities: { orderBy: [{ position: "asc" }, { startMinutes: "asc" }] } } },
        legs: { orderBy: { direction: "asc" } },
        expenses: { orderBy: { timestamp: "asc" }, include: { shares: true } },
        settlements: { orderBy: { paidAt: "asc" } },
        polls: { orderBy: { createdAt: "asc" } },
        members: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, role: true, userId: true } },
      },
    }),
    prisma.tripMember.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        trip: { select: { userId: true, currentLocation: true, destination: true, startDate: true } },
        votes: { include: { poll: { select: { question: true, optionsJson: true } } } },
        shares: { include: { expense: { select: { title: true } } } },
        expensesPaid: { orderBy: { timestamp: "asc" } },
      },
    }),
    prisma.checkIn.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, omit: { contactToken: true } }),
    prisma.placeFact.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
  ]);
  return { user, trips, memberships, checkIns, placeFacts, places: await placeNames(placeFacts.map((fact) => fact.placeId)) };
}
type Account = Awaited<ReturnType<typeof readAccount>>;
type OwnTrip = Account["trips"][number];
type Membership = Account["memberships"][number];

interface Preferences {
  interests: string[];
  pace: string;
  maxBudget: number | null;
  avoidStairs: boolean;
  mustSee: string;
}

function wordsFor(language: Language) {
  const locale = language === "hi" ? "hi-IN-u-nu-latn" : "en-IN";
  const t = (text: string, values?: Values) => translate(language, text, values);
  const format = (date: Date, timeZone: string, options: Intl.DateTimeFormatOptions) => date.toLocaleString(locale, { timeZone, day: "numeric", month: "short", year: "numeric", ...options }).replace(/\b[ap]m\b/, (half) => half.toUpperCase());
  const time = { hour: "numeric", minute: "2-digit" } as const;
  return {
    t,
    /** The words for a stored value. Values from older versions are shown as they are. */
    label: (options: readonly (readonly [string, string, ...unknown[]])[] | Record<string, string>, value: string) =>
      t((Array.isArray(options) ? options.find(([v]) => v === value)?.[1] : (options as Record<string, string>)[value]) ?? value),
    money: (rupees: number) => `₹${rupees.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2, maximumFractionDigits: 2 })}`,
    day: (date: string) => (isDate(date) ? format(new Date(`${date}T00:00:00Z`), "UTC", { weekday: "short" }) : date),
    moment: (date: Date) => format(date, "Asia/Kolkata", time),
    /** A stored local time, "YYYY-MM-DDTHH:MM". */
    local: (at: string | null) => (!at ? "?" : isDate(at.slice(0, 10)) ? format(new Date(`${at.slice(0, 16)}:00Z`), "UTC", time) : at),
    clock: (minutes: number) => `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${Math.floor(minutes / 60) % 24 < 12 ? "AM" : "PM"}`,
  };
}
type Words = ReturnType<typeof wordsFor>;

const join = (parts: (string | false | null | undefined)[], separator = " · ") => parts.filter(Boolean).join(separator);

function writePreferences(pdf: PdfWriter, { t, label, money }: Words, prefsJson: string) {
  const prefs = fromJson<Preferences | null>(prefsJson, null);
  if (!prefs) return;
  pdf.subheading(t("Your private answers for the group"));
  if (prefs.interests.length) pdf.field(t("What do you like?"), prefs.interests.map((i) => label(INTERESTS, i)).join(", "));
  pdf.field(t("Pace"), label(PACES, prefs.pace));
  if (prefs.maxBudget !== null) pdf.field(t("The most you want to spend (₹)"), money(prefs.maxBudget));
  if (prefs.avoidStairs) pdf.field(t("Avoid places with many steps"), t("Yes"));
  if (prefs.mustSee) pdf.field(t("One place you must see"), prefs.mustSee);
}

function writeTrip(pdf: PdfWriter, words: Words, trip: OwnTrip, own: Membership | undefined) {
  const { t, label, money, day, moment, local, clock } = words;
  const names = new Map(trip.members.map((m) => [m.id, m.name]));
  const nameOf = (id: string | null) => (id && names.get(id)) || "?";

  pdf.heading(t("Trip to {place}", { place: trip.destination }));
  pdf.field(t("Starting from"), trip.currentLocation);
  pdf.field(t("First day"), trip.startDate ? day(trip.startDate) : t("No dates yet"));
  pdf.field(t("Number of days"), String(trip.durationDays));
  pdf.field(t("Number of people"), String(trip.travelersCount));
  pdf.field(t("Number of rooms"), String(trip.roomsCount));
  pdf.field(t("Budget for everyone together (₹)"), money(trip.totalBudget));
  pdf.field(t("Spending"), label(STYLES, trip.travelStyle));
  const stay = readStay(trip);
  pdf.field(
    t("Stay"),
    trip.hasStay
      ? t("I already have a free place to stay")
      : stay ? join([stay.name, label(STAYS, stay.tier), stay.isActualPrice && `${t("Your price")}: ${money(stay.low)}`]) : label(HOTELS, trip.hotelPreference)
  );
  pdf.field(t("Pace"), label(PACES, trip.pace));
  pdf.field(t("Start of the day"), label(WAKE_TIMES, trip.wakeTimePreference));
  if (trip.arrivalTime) pdf.field(t("Arrival time on the first day"), trip.arrivalTime);
  if (trip.departureTime) pdf.field(t("Departure time on the last day"), trip.departureTime);
  const lists = [[t("What do you like?"), fromJson<string[]>(trip.interestsJson, []).map((i) => label(INTERESTS, i))], [t("Places you must see"), fromJson<string[]>(trip.mustSeeJson, [])], [t("Places you would like to see"), fromJson<string[]>(trip.niceToSeeJson, [])], [t("Ways to travel"), fromJson<string[]>(trip.transportPreferenceJson, []).map((mode) => label(MODES, mode))]] as const;
  for (const [name, items] of lists) if (items.length) pdf.field(name, items.join(", "));
  const comfort = comfortOf(trip);
  if (comfort.maxWalkMeters !== null) pdf.field(t("Longest walk at one time"), t("{n} m", { n: comfort.maxWalkMeters }));
  if (comfort.avoidStairs) pdf.field(t("Avoid places with many steps"), t("Yes"));
  if (comfort.restAfterLunch) pdf.field(t("Rest after lunch"), t("Yes"));
  if (comfort.breakEveryMinutes !== null) pdf.field(t("Break and toilet stop"), t("Every {n} minutes", { n: comfort.breakEveryMinutes }));
  if (comfort.diet !== "Any") pdf.field(t("Food rules"), label(DIETS, comfort.diet));
  if (comfort.allergies) pdf.field(t("Allergies"), comfort.allergies);
  if (comfort.reminders.length) pdf.field(t("Reminder times, for example for medicine"), comfort.reminders.join(", "));
  // Asked by the first version of the app; the comfort settings replaced them.
  if (trip.foodPreference !== "No Preference") pdf.field(t("Food"), trip.foodPreference);
  if (trip.mobilityConstraint !== "None") pdf.field(t("Moving around"), trip.mobilityConstraint);
  if (trip.indoorOutdoorTolerance !== "No Preference") pdf.field(t("Indoors or outdoors"), trip.indoorOutdoorTolerance);
  if (trip.safetyFlag) pdf.field(t("Extra care after dark"), t("Yes"));
  pdf.field(t("Trip made on"), moment(trip.createdAt));

  for (const plan of trip.days) {
    pdf.subheading(join([t("Day {n}", { n: plan.dayNumber }), plan.date && day(plan.date)]));
    if (!plan.activities.length) pdf.note(t("Nothing is planned for this day."));
    for (const stop of plan.activities) {
      const pause = stop.activity in MEALS;
      const booked = stop.bookingStatus === "booked" && `${t("Booked by you")}${stop.bookingId ? `: ${stop.bookingId}` : ""}`;
      const details = pause ? "" : join([
        stop.cost === null ? t("Ticket price not known") : stop.cost === 0 ? t("Free entry") : t("{amount} per person", { amount: money(stop.cost) }),
        stop.openingHours && t("Usually open {hours}", { hours: stop.openingHours }),
        booked,
        stop.isUserAdded && t("Added by you"),
        stop.isLocked && t("Locked"),
      ]);
      const time = stop.startMinutes === null ? stop.time : stop.durationMinutes === null ? clock(stop.startMinutes) : `${clock(stop.startMinutes)} – ${clock(stop.startMinutes + stop.durationMinutes)}`;
      pdf.row([
        { text: time, width: 0.26, muted: true },
        { text: pause ? t(MEALS[stop.activity]) : stop.location || stop.activity, width: 0.3, bold: !pause },
        { text: join([details, stop.completedAt && `${t("Done")}: ${moment(stop.completedAt)}`]), width: 0.44 },
      ]);
    }
  }

  if (trip.legs.length) pdf.subheading(t("Tickets"));
  for (const leg of trip.legs) {
    const backup = fromJson<LegTimes | null>(leg.backupJson, null);
    const describe = (l: LegTimes) => join([`${label(MODES, l.mode)} ${l.number}`.trim(), (l.departAt || l.arriveAt) && `${local(l.departAt)} – ${local(l.arriveAt)}`, l.cost > 0 && t("{amount} for everyone", { amount: money(l.cost) })]);
    pdf.field(
      leg.direction === "outbound" ? t("Going there") : t("Coming back"),
      join([
        `${leg.fromPlace} – ${leg.toPlace}`,
        describe(leg),
        join([label(TICKET_STATUSES, leg.status), leg.decideBy && t("Decide by {date}", { date: day(leg.decideBy) })]),
        backup && `${leg.usingBackup ? t("Plan B, in use") : t("Plan B")}: ${describe(backup)}`,
      ], "\n")
    );
  }

  if (trip.members.length > 1) {
    pdf.subheading(t("People"));
    for (const member of trip.members) pdf.field(member.name, member.userId ? label(ROLES, member.role) : t("No account, only shares costs"));
  }
  if (own) writePreferences(pdf, words, own.prefsJson);

  if (trip.expenses.length) {
    pdf.subheading(`${t("All expenses")}: ${money(trip.expenses.reduce((sum, e) => sum + e.amount, 0))}`);
    for (const expense of trip.expenses) {
      const shares = expense.shares.map((s) => `${nameOf(s.memberId)} ${money(s.amountPaise / 100)}`).join(", ");
      pdf.row([
        { text: moment(expense.timestamp), width: 0.26, muted: true },
        { text: join([expense.title, expense.note], "\n"), width: 0.3, bold: true },
        { text: join([join([label(EXPENSE_CATEGORIES, expense.category), expense.paymentMethod]), expense.paidById && t("Paid by {name}", { name: nameOf(expense.paidById) }), expense.shares.length > 1 && t("Split: {shares}", { shares })], "\n"), width: 0.3 },
        { text: money(expense.amount), width: 0.14, bold: true },
      ]);
    }
  }
  if (trip.settlements.length) {
    pdf.subheading(t("Paid back"));
    for (const s of trip.settlements) pdf.field(moment(s.paidAt), t("{from} paid {to} {amount}", { from: nameOf(s.fromId), to: nameOf(s.toId), amount: money(s.amountPaise / 100) }));
  }
  if (trip.polls.length) {
    pdf.subheading(t("Votes"));
    for (const poll of trip.polls) {
      const options = fromJson<string[]>(poll.optionsJson, []);
      const vote = own?.votes.find((v) => v.pollId === poll.id);
      pdf.field(poll.question, join([options.join(", "), vote && t("Your vote: {option}", { option: options[vote.optionIndex] ?? "?" }), poll.isClosed && t("This poll is closed.")], "\n"));
    }
  }

  const alternatives = trip.planSource === "legacy" ? [] : fromJson<GeneratedPlan[]>(trip.alternativePlansJson, []);
  if (alternatives.length) pdf.subheading(t("Plans you could choose from"));
  for (const plan of alternatives) {
    const places = plan.dayByDay.flatMap((d) => d.activities).filter((a) => a.placeId).map((a) => a.location);
    pdf.field(join([t(PLANS[plan.planType]?.name ?? plan.planName), t("about {amount}", { amount: money(Math.round(plan.estimatedTotalCost)) })], "\n"), places.join(", "));
  }
}

/** Trips that belong to someone else show only what this person added. */
function writeJoinedTrip(pdf: PdfWriter, words: Words, member: Membership) {
  const { t, label, money, day, moment } = words;
  pdf.heading(t("Shared with you: trip to {place}", { place: member.trip.destination }));
  pdf.field(t("Starting from"), member.trip.currentLocation);
  if (member.trip.startDate) pdf.field(t("First day"), day(member.trip.startDate));
  pdf.field(t("Your name on this trip"), member.name);
  pdf.field(t("What you can do"), label(ROLES, member.role));
  pdf.field(t("Joined on"), moment(member.createdAt));
  if (member.leftAt) pdf.field(t("Left on"), moment(member.leftAt));
  writePreferences(pdf, words, member.prefsJson);
  if (member.expensesPaid.length) pdf.subheading(t("Expenses you paid"));
  for (const e of member.expensesPaid) pdf.field(moment(e.timestamp), join([join([e.title, label(EXPENSE_CATEGORIES, e.category), e.paymentMethod, money(e.amount)]), e.note], "\n"));
  if (member.shares.length) pdf.subheading(t("Your share of expenses"));
  for (const share of member.shares) pdf.field(share.expense.title, money(share.amountPaise / 100));
  if (member.votes.length) pdf.subheading(t("Votes"));
  for (const vote of member.votes) pdf.field(vote.poll.question, t("Your vote: {option}", { option: fromJson<string[]>(vote.poll.optionsJson, [])[vote.optionIndex] ?? "?" }));
}

export async function accountPdf(userId: string, now = new Date()): Promise<Buffer> {
  const { user, trips, memberships, checkIns, placeFacts, places } = await readAccount(userId);
  const language: Language = user.language === "hi" ? "hi" : "en";
  const words = wordsFor(language);
  const { t, label, moment } = words;
  const title = t("Your Travel Saathi data");
  const pdf = new PdfWriter(title, language);

  pdf.title(title);
  pdf.note(t("Made on {date}. Times are in India time.", { date: moment(now) }));
  pdf.heading(t("About you"));
  pdf.field(t("Name"), user.name);
  pdf.field(t("Email"), user.email);
  pdf.field(t("Language"), language === "hi" ? "हिन्दी" : "English");
  pdf.field(t("Account made on"), moment(user.createdAt));

  const contacts = fromJson<{ name: string; phone: string }[]>(user.safety?.contactsJson, []);
  if (contacts.length) pdf.heading(t("My people"));
  for (const contact of contacts) pdf.field(contact.name, contact.phone);

  if (!trips.length && !memberships.length) pdf.note(t("You have no trips."));
  for (const trip of trips) writeTrip(pdf, words, trip, memberships.find((m) => m.tripId === trip.id));
  for (const member of memberships) if (member.trip.userId !== userId) writeJoinedTrip(pdf, words, member);

  if (checkIns.length) pdf.heading(t("Tell someone if I do not check in"));
  for (const c of checkIns) {
    pdf.subheading(join([c.contactName, c.contactEmail]));
    pdf.field(t("I will check in by"), moment(c.dueAt));
    pdf.field(t("Status"), label(CHECK_IN_STATUSES, c.status));
    if (c.alertedAt) pdf.field(t("Your contact was emailed"), moment(c.alertedAt));
    if (c.note) pdf.field(t("Note for them (optional)"), c.note);
    if (c.lat !== null && c.lon !== null) pdf.field(t("Your location"), `${c.lat}, ${c.lon}`);
    pdf.field(t("Set up on"), moment(c.createdAt));
  }

  if (placeFacts.length) pdf.heading(t("What you reported about places"));
  for (const fact of placeFacts) {
    const known = PLACE_FACTS.find(([key]) => key === fact.key);
    pdf.field(places.get(fact.placeId) ?? fact.placeId, join([`${known ? t(known[1]) : fact.key}: ${label(known?.[2] ?? [], fact.value)}`, moment(fact.createdAt)]));
  }
  return pdf.finish((page, pages) => t("Page {page} of {pages}", { page, pages }));
}
