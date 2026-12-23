import { randomUUID } from "crypto";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../server/app.js";
import { prisma } from "../server/db.js";
import { PdfWriter } from "../server/export/pdf.js";
import { addDays, todayInIndia, weekdayOf } from "../shared/dates.js";

const mail = vi.hoisted(() => ({ sent: [] as { to: { address: string }; subject: string; text: string }[], fail: false }));
vi.mock("nodemailer", () => ({
  default: {
    createTransport: () => ({
      sendMail: async (message: (typeof mail.sent)[number]) => {
        if (mail.fail) throw new Error("mail server is down");
        mail.sent.push(message);
      },
    }),
  },
}));

const enabled = Boolean(process.env.DATABASE_URL);
if (!enabled) console.warn("TEST_DATABASE_URL is not set, so the API tests are skipped.");

const app = createApp();
type Agent = ReturnType<typeof request.agent>;
const password = "correct horse";

async function signUp(name: string): Promise<Agent> {
  const agent = request.agent(app);
  await agent.post("/api/auth/signup").send({ name, email: `${name.toLowerCase()}@example.com`, password }).expect(200).expect((res) => {
    const token = String(res.headers["set-cookie"]).match(/csrf_token=([\w-]+)/)?.[1];
    agent.set("X-CSRF-Token", token ?? "");
  });
  return agent;
}

const nextMonday = () => {
  let date = addDays(todayInIndia(), 3);
  while (weekdayOf(date) !== 1) date = addDays(date, 1);
  return date;
};
const form = (extra = {}) => ({ currentLocation: "Bengaluru", destination: "Delhi", startDate: nextMonday(), durationDays: 3, travelersCount: 2, budget: 30000, interests: ["Historical"], pace: "Relaxed", ...extra });

async function makeTrip(agent: Agent, extra = {}) {
  const { body } = await agent.post("/api/trips").send(form(extra)).expect(201);
  return (await agent.get(`/api/trips/${body.tripId}`).expect(200)).body.trip;
}
const sightsOn = (trip: any, day = 1) => trip.days[day - 1].activities.filter((a: any) => !a.isAutomatic);
const allSights = (trip: any) => trip.days.flatMap((d: any) => d.activities.filter((a: any) => !a.isAutomatic));
const planOf = (trip: any) => trip.days.map((d: any) => d.activities.map(({ id, startMinutes, location }: any) => ({ id, startMinutes, location })));

describe.skipIf(!enabled)("API", () => {
  beforeAll(() => {
    // No test may reach a real outside service.
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE "User", "Trip", "Destination", "PlaceFact" CASCADE');
    mail.sent = [];
    mail.fail = false;
    vi.stubEnv("SMTP_URL", "smtp://localhost");
    vi.stubEnv("MAIL_FROM", "trips@example.com");
  });
  afterAll(() => prisma.$disconnect());

  it("makes a dated plan that breaks no rules", async () => {
    const trip = await makeTrip(await signUp("Asha"));
    expect(trip.days.map((d: any) => d.date)).toEqual([0, 1, 2].map((n) => addDays(trip.startDate, n)));
    expect(trip.issues.filter((i: any) => i.level === "problem")).toEqual([]);
    expect(trip.planSource).toBe("rules");
    expect(trip.costs.low).toBeLessThan(trip.costs.high);
    expect(trip.alternativePlans).toHaveLength(5);
  });

  it("refuses bad input and an unknown destination instead of inventing one", async () => {
    const agent = await signUp("Asha");
    await agent.post("/api/trips").send(form({ startDate: "2020-01-01" })).expect(400);
    await agent.post("/api/trips").send(form({ durationDays: 0 })).expect(400);
    await agent.post("/api/trips").send(form({ destination: "Atlantis" })).expect(422);
    await request(app).get("/api/trips").expect(401);
  });

  it("hides trips from other people", async () => {
    const trip = await makeTrip(await signUp("Asha"));
    const other = await signUp("Ravi");
    for (const path of ["", "/money", "/group", "/calendar.ics"]) await other.get(`/api/trips/${trip.id}${path}`).expect(404);
    await other.delete(`/api/trips/${trip.id}`).expect(404);
    await other.patch(`/api/trips/${trip.id}/stops/${sightsOn(trip)[0].id}`).send({ isLocked: true }).expect(404);
  });

  it("does not change a stop of another trip", async () => {
    const owner = await signUp("Asha");
    const first = await makeTrip(owner);
    const second = await makeTrip(await signUp("Ravi"));
    await owner.patch(`/api/trips/${first.id}/stops/${sightsOn(second)[0].id}`).send({ isBooked: true }).expect(404);
  });

  it("locks, swaps, moves, removes and adds stops, and undoes each one", async () => {
    const agent = await signUp("Asha");
    let trip = await makeTrip(agent);
    const url = `/api/trips/${trip.id}`;
    const stop = sightsOn(trip)[0];
    const { options } = (await agent.get(`${url}/stops/${stop.id}/swaps`).expect(200)).body;
    expect(options.length).toBeGreaterThan(0);

    await agent.patch(`${url}/stops/${stop.id}`).send({ isLocked: true }).expect(200);
    await agent.post(`${url}/stops/${stop.id}/swap`).send({ placeId: options[0].placeId }).expect(409);
    trip = (await agent.patch(`${url}/stops/${stop.id}`).send({ isLocked: false }).expect(200)).body.trip;

    const changes: [string, () => Promise<any>][] = [
      ["swap", () => agent.post(`${url}/stops/${stop.id}/swap`).send({ placeId: options[0].placeId })],
      ["move", () => agent.post(`${url}/stops/${stop.id}/move`).send({ dayNumber: 2, index: 0 })],
      ["remove", () => agent.delete(`${url}/stops/${stop.id}`)],
      ["add", () => agent.post(`${url}/stops`).send({ dayNumber: 3, name: "Visit my aunt", minutes: 60, cost: 0 })],
      ["improve", () => agent.post(`${url}/days/2/improve`)],
    ];
    for (const [name, change] of changes) {
      const res = await change();
      expect(res.status, `${name}: ${res.body.error}`).toBeLessThan(300);
      if (name === "move") {
        expect(sightsOn(res.body.trip, 1).some((a: any) => a.id === stop.id)).toBe(false);
        expect(sightsOn(res.body.trip, 2)[0].id).toBe(stop.id);
      }
      if (name === "remove") expect(allSights(res.body.trip).some((a: any) => a.id === stop.id)).toBe(false);
      if (name === "add") expect(sightsOn(res.body.trip, 3).some((a: any) => a.location === "Visit my aunt")).toBe(true);
      const undone = await agent.post(`${url}/undo`).expect(200);
      expect(planOf(undone.body.trip), name).toEqual(planOf(trip));
    }
    await agent.post(`${url}/undo`).expect(409);
  });

  it("keeps locked and added stops when a day is improved", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const stop = sightsOn(trip)[0];
    await agent.patch(`/api/trips/${trip.id}/stops/${stop.id}`).send({ isLocked: true }).expect(200);
    const improved = (await agent.post(`/api/trips/${trip.id}/days/1/improve`).expect(200)).body.trip;
    expect(sightsOn(improved).find((a: any) => a.id === stop.id)).toMatchObject({ isLocked: true });
  });

  it("applies one saving to one thing", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent, { destination: "Jaipur", durationDays: 2 });
    const swap = trip.savings.find((s: any) => s.kind === "swap");
    expect(swap).toBeDefined();
    const after = (await agent.post(`/api/trips/${trip.id}/savings`).send({ savingId: swap.id }).expect(200)).body.trip;
    const before = new Map(allSights(trip).map((a: any) => [a.id, a.location]));
    expect(allSights(after).filter((a: any) => before.get(a.id) !== a.location)).toHaveLength(1);
    await agent.post(`/api/trips/${trip.id}/savings`).send({ savingId: swap.id }).expect(409);
  });

  it("switches plans, changes settings and moves the dates", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const relaxed = (await agent.post(`/api/trips/${trip.id}/select-plan`).send({ planType: "C" }).expect(200)).body.trip;
    expect(relaxed.planType).toBe("C");
    const startDate = addDays(trip.startDate, 7);
    const moved = (await agent.patch(`/api/trips/${trip.id}`).send({ startDate, stay: { tier: "budget", name: "My hotel", pricePerNight: 1500 } }).expect(200)).body.trip;
    expect(moved.days[0].date).toBe(startDate);
    expect(moved.costs.lines.find((l: any) => l.category === "stay")).toMatchObject({ basis: "yours", low: 3000, high: 3000 });
    const replanned = (await agent.post(`/api/trips/${trip.id}/replan`).expect(200)).body.trip;
    expect(replanned.stay.name).toBe("My hotel");
  });

  it("gives a calendar file", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const { text } = await agent.get(`/api/trips/${trip.id}/calendar.ics`).expect(200);
    expect(text.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(trip.days.flatMap((d: any) => d.activities).length);
    expect(text.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  });

  it("replans day 1 around a late train, and again for the backup", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const day = trip.startDate;
    const leg = {
      mode: "Train", number: "12007", fromPlace: "Bengaluru", toPlace: "Delhi", departAt: `${day}T10:00`, arriveAt: `${day}T13:00`, cost: 600, status: "waitlisted", decideBy: addDays(day, -1),
      backup: { mode: "Bus", number: "KSRTC", departAt: `${day}T12:00`, arriveAt: `${day}T16:00`, cost: 900 }, usingBackup: false,
    };
    const put = async (body: object) => (await agent.put(`/api/trips/${trip.id}/legs/outbound`).send(body).expect(200)).body.trip;
    const first = (t: any) => t.days[0].activities[0]?.startMinutes ?? Infinity;
    const main = await put(leg);
    expect(first(main)).toBeGreaterThanOrEqual(13 * 60);
    expect(main.costs.lines.find((l: any) => l.category === "intercity")).toMatchObject({ low: 600, basis: "yours" });
    const backup = await put({ ...leg, usingBackup: true });
    expect(first(backup)).toBeGreaterThanOrEqual(16 * 60);
    const undone = (await agent.post(`/api/trips/${trip.id}/undo`).expect(200)).body.trip;
    expect(undone.legs[0].usingBackup).toBe(false);
    await agent.put(`/api/trips/${trip.id}/legs/outbound`).send({ ...leg, arriveAt: `${day}T09:00` }).expect(400);
  });

  it("warns about a storm, offers an indoor place and never invents weather", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent, { startDate: addDays(todayInIndia(), 1) });
    const refresh = async () => {
      const { updated } = (await agent.post(`/api/trips/${trip.id}/weather`).expect(200)).body;
      return { updated, ...(await agent.get(`/api/trips/${trip.id}`).expect(200)).body };
    };
    expect(await refresh()).toMatchObject({ updated: false, trip: { weather: null, alerts: [] } });

    const time = [0, 1, 2, 3, 4].map((n) => addDays(todayInIndia(), n));
    const daily = { time, weather_code: time.map(() => 95), temperature_2m_max: time.map(() => 30), temperature_2m_min: time.map(() => 20), precipitation_sum: time.map(() => 60) };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ daily }));
    const { updated, trip: warned } = await refresh();
    expect(updated).toBe(true);
    expect(warned.weather.days).toHaveLength(3);
    const alert = warned.alerts.find((a: any) => a.alternativePlaceId);
    expect(alert).toMatchObject({ source: "Open-Meteo", message: "storm" });
    const after = (await agent.post(`/api/trips/${trip.id}/alerts/${alert.id}/accept`).expect(200)).body.trip;
    expect(allSights(after).some((a: any) => a.placeId === alert.alternativePlaceId)).toBe(true);
    expect(after.alerts.some((a: any) => a.id === alert.id)).toBe(false);
  });

  it("shares a read-only page without money or people, until the link is turned off", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const { links } = (await agent.post(`/api/trips/${trip.id}/links`).send({ kind: "view" }).expect(201)).body;
    const { body } = await request(app).get(`/api/public/trips/${links[0].token}`).expect(200);
    expect(body.trip.days).toHaveLength(3);
    expect(JSON.stringify(body)).not.toMatch(/budget|"cost|booking|Asha|comfort|allerg/i);
    await agent.delete(`/api/trips/${trip.id}/links/${links[0].id}`).expect(200);
    await request(app).get(`/api/public/trips/${links[0].token}`).expect(404);
  });

  it("lets a group join, vote and answer privately, with roles", async () => {
    const owner = await signUp("Asha");
    const trip = await makeTrip(owner);
    const url = `/api/trips/${trip.id}`;
    const withGuest = (await owner.post(`${url}/members`).send({ name: "Ravi (no account)" }).expect(201)).body;
    const guest = withGuest.members.find((m: any) => m.isGuest);
    const token = (await owner.post(`${url}/links`).send({ kind: "invite", role: "viewer" }).expect(201)).body.links[0].token;
    await request(app).get(`/api/public/trips/${token}`).expect(404);

    const ravi = await signUp("Ravi");
    await ravi.post(`/api/public/invites/${token}/join`).send({ guestId: guest.id }).expect(200);
    await ravi.get(url).expect(200);
    await ravi.post(`${url}/undo`).expect(403);
    await ravi.delete(url).expect(403);
    expect((await ravi.get("/api/trips").expect(200)).body.trips).toMatchObject([{ id: trip.id, isOwner: false }]);

    await ravi.put(`${url}/preferences`).send({ interests: ["Nature", "Temples"], pace: "Relaxed", maxBudget: 1234, avoidStairs: true, mustSee: "Lotus Temple" }).expect(200);
    const seen = (await owner.put(`${url}/preferences`).send({ interests: ["Nature"], pace: "Packed", maxBudget: null, avoidStairs: false, mustSee: "" }).expect(200)).body;
    expect(JSON.stringify(seen)).not.toContain("1234");
    expect(seen.summary).toMatchObject({ answered: 2, fitsBudget: null, interests: [{ name: "Nature", votes: 2 }, { name: "Temples", votes: 1 }] });
    await owner.post(`${url}/preferences/apply`).expect(200);
    expect((await owner.get(url)).body.trip).toMatchObject({ pace: "Relaxed", comfort: { avoidStairs: true } });

    const poll = (await owner.post(`${url}/polls`).send({ question: "Train or bus?", options: ["Train", "Bus"] }).expect(201)).body.polls[0];
    await ravi.put(`${url}/polls/${poll.id}/vote`).send({ option: 1 }).expect(200);
    const voted = (await ravi.put(`${url}/polls/${poll.id}/vote`).send({ option: 0 }).expect(200)).body.polls[0];
    expect(voted).toMatchObject({ yourVote: 0, options: [{ votes: 1 }, { votes: 0 }] });

    await owner.delete(`${url}/members/${guest.id}`).expect(200);
    await ravi.get(url).expect(404);
  });

  it("refuses changes sent by another website's page", async () => {
    const owner = await signUp("Asha");
    const trip = await makeTrip(owner);
    await owner.delete(`/api/trips/${trip.id}`).set("Sec-Fetch-Site", "cross-site").expect(403);
    await owner.delete(`/api/trips/${trip.id}`).set("X-CSRF-Token", "").expect(403);
    await owner.delete(`/api/trips/${trip.id}`).set("X-CSRF-Token", "guess").expect(403);
    await owner.delete(`/api/trips/${trip.id}`).set("Sec-Fetch-Site", "same-origin").expect(200);
  });

  it("keeps the owner's health details from the group", async () => {
    const owner = await signUp("Asha");
    const trip = await makeTrip(owner, { comfort: { allergies: "peanuts", reminders: ["08:00"] } });
    const token = (await owner.post(`/api/trips/${trip.id}/links`).send({ kind: "invite", role: "editor" })).body.links[0].token;
    const ravi = await signUp("Ravi");
    await ravi.post(`/api/public/invites/${token}/join`).send({}).expect(200);
    const { body } = await ravi.get(`/api/trips/${trip.id}`).expect(200);
    expect(JSON.stringify(body)).not.toContain("peanuts");
    await ravi.patch(`/api/trips/${trip.id}`).send({ comfort: { ...body.trip.comfort, avoidStairs: true } }).expect(200);
    expect((await owner.get(`/api/trips/${trip.id}`)).body.trip.comfort).toMatchObject({ allergies: "peanuts", reminders: ["08:00"], avoidStairs: true });
  });

  it("splits costs to the paisa, stores a repeated request once and settles to zero", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const url = `/api/trips/${trip.id}`;
    await agent.post(`${url}/members`).send({ name: "Ravi" });
    const { members } = (await agent.post(`${url}/members`).send({ name: "Meera" })).body;
    const ids = members.map((m: any) => m.id);
    const expense = { id: randomUUID(), title: "Dinner", amount: 100, category: "Food", paidById: ids[0], split: ids.map((memberId: string) => ({ memberId })) };
    await agent.post(`${url}/expenses`).send(expense).expect(201);
    let money = (await agent.post(`${url}/expenses`).send(expense).expect(200)).body;
    expect(money.expenses).toHaveLength(1);
    expect(money.expenses[0].shares.map((s: any) => s.amountPaise).sort()).toEqual([3333, 3333, 3334]);
    expect(money.members.reduce((sum: number, m: any) => sum + m.balancePaise, 0)).toBe(0);
    for (const payment of money.suggestedPayments) money = (await agent.post(`${url}/settlements`).send(payment).expect(201)).body;
    expect(money.members.every((m: any) => m.balancePaise === 0)).toBe(true);

    await agent.post(`${url}/expenses`).send({ ...expense, id: randomUUID(), amount: -5 }).expect(400);
    await agent.post(`${url}/expenses`).send({ ...expense, id: randomUUID(), split: [{ memberId: ids[0], amountPaise: 1 }] }).expect(400);
    await agent.post(`${url}/expenses`).send({ ...expense, id: randomUUID(), paidById: "someone" }).expect(400);
    const other = await makeTrip(agent);
    await agent.delete(`/api/trips/${other.id}/expenses/${expense.id}`).expect(404);
  });

  it("emails a contact only after they agree and only when the traveller is late", async () => {
    const { sendDueCheckIns } = await import("../server/trips/checkins.js");
    const agent = await signUp("Asha");
    const dueAt = new Date(Date.now() + 60 * 60_000);
    const later = new Date(dueAt.getTime() + 11 * 60_000);
    const body = { contactName: "Meera", contactEmail: "meera@example.com", dueAt, note: "Trek to the falls" };
    const [checkIn] = (await agent.post("/api/safety/check-ins").send(body).expect(201)).body.checkIns;
    expect(checkIn).toMatchObject({ status: "awaiting_contact" });
    expect(checkIn.contactToken).toBeUndefined();
    const token = mail.sent[0].text.match(/check-in\/([\w-]+)/)![1];
    await request(app).post(`/api/public/check-ins/${token}/answer`).send({ agree: true }).expect(200);
    expect(await sendDueCheckIns()).toBe(0);
    mail.fail = true;
    expect(await sendDueCheckIns(later)).toBe(0);
    mail.fail = false;
    expect(await sendDueCheckIns(later)).toBe(1);
    expect(await sendDueCheckIns(later)).toBe(0);
    expect(mail.sent[1]).toMatchObject({ to: { address: "meera@example.com" }, subject: "Asha has not checked in" });

    const [second] = (await agent.post("/api/safety/check-ins").send(body).expect(201)).body.checkIns;
    await agent.post(`/api/safety/check-ins/${second.id}/safe`).expect(200);
    expect(await sendDueCheckIns(later)).toBe(0);
    vi.stubEnv("SMTP_URL", "");
    expect((await agent.get("/api/safety")).body.checkInsEnabled).toBe(false);
    await agent.post("/api/safety/check-ins").send(body).expect(503);
  });

  it("resets a forgotten password once and ends older sessions", async () => {
    const forgot = (email: string) => request(app).post("/api/auth/forgot-password").send({ email });
    const reset = (token: string, newPassword: string) => request(app).post("/api/auth/reset-password").send({ token, password: newPassword });
    const phone = await signUp("Leela");
    const unknown = await forgot("nobody@example.com").expect(200);
    const known = await forgot(" Leela@Example.com ").expect(200);
    expect(known.body).toEqual(unknown.body);
    await vi.waitFor(() => expect(mail.sent).toHaveLength(1));
    expect(mail.sent[0].to.address).toBe("leela@example.com");
    const token = mail.sent[0].text.match(/https:\/\/trips\.example\/reset-password#(\S+)/)![1];

    await reset(token, "short").expect(400);
    await reset(`${token}x`, "a new password").expect(400);
    await phone.get("/api/auth/me").expect(200);

    const done = await reset(token, "a new password").expect(200);
    expect(done.body.user.email).toBe("leela@example.com");
    await request(app).get("/api/auth/me").set("Cookie", done.headers["set-cookie"]).expect(200);
    await reset(token, "another password").expect(400);
    await phone.get("/api/auth/me").expect(401);
    await phone.get("/api/trips").expect(401);
    await request(app).post("/api/auth/login").send({ email: "leela@example.com", password }).expect(401);
    await request(app).post("/api/auth/login").send({ email: "leela@example.com", password: "a new password" }).expect(200);
  });

  it("refuses an old reset link", async () => {
    await signUp("Leela");
    await request(app).post("/api/auth/forgot-password").send({ email: "leela@example.com" }).expect(200);
    await vi.waitFor(() => expect(mail.sent).toHaveLength(1));
    const token = mail.sent[0].text.match(/reset-password#(\S+)/)![1];
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 31 * 60_000 });
    try {
      await request(app).post("/api/auth/reset-password").send({ token, password: "a new password" }).expect(400);
    } finally {
      vi.useRealTimers();
    }
  });

  it("limits reset emails to one address and says when the site cannot send any", async () => {
    const forgot = () => request(app).post("/api/auth/forgot-password").send({ email: "often@example.com" });
    vi.stubEnv("SMTP_URL", "");
    await forgot().expect(503);
    vi.stubEnv("SMTP_URL", "smtp://localhost");
    for (let i = 0; i < 4; i++) await forgot().expect(200);
    await forgot().expect(429);
  });

  it("exports and deletes an account, and keeps other people's balances right", async () => {
    const owner = await signUp("Asha");
    const trip = await makeTrip(owner);
    const token = (await owner.post(`/api/trips/${trip.id}/links`).send({ kind: "invite", role: "editor" })).body.links[0].token;
    const ravi = await signUp("Ravi");
    await ravi.post(`/api/public/invites/${token}/join`).send({}).expect(200);
    const { members } = (await ravi.get(`/api/trips/${trip.id}/group`)).body;
    const ids = members.map((m: any) => m.id);
    await ravi.post(`/api/trips/${trip.id}/expenses`).send({ id: randomUUID(), title: "Taxi", amount: 200, category: "Transport", paidById: ids[1], split: ids.map((memberId: string) => ({ memberId })) }).expect(201);

    // Letters in a PDF are stored as glyph numbers, so this looks at what is given to the writer.
    const row = vi.spyOn(PdfWriter.prototype, "row");
    const exported = await ravi.get("/api/account/export").expect(200).expect("Content-Type", "application/pdf").expect("Content-Disposition", 'attachment; filename="travel-saathi-data.pdf"');
    expect(exported.body.subarray(0, 5).toString()).toBe("%PDF-");
    const ravisData = row.mock.calls.map(([cells]) => cells.map((c) => c.text).join(": "));
    expect(ravisData).toEqual(expect.arrayContaining(["Email: ravi@example.com", "What you can do: Can change the plan", "Taxi: ₹100"]));
    expect(ravisData.join()).not.toContain("$2"); // how a password hash starts

    row.mockClear();
    await owner.patch("/api/account").send({ language: "hi" }).expect(200);
    await owner.get("/api/account/export").expect(200);
    const ashasData = row.mock.calls.map(([cells]) => cells.map((c) => c.text).join(": "));
    expect(ashasData).toEqual(expect.arrayContaining(["ईमेल: asha@example.com", "कहाँ से: Bengaluru"]));
    expect(ashasData.join()).toContain(sightsOn(trip)[0].location);
    expect(ashasData.join()).not.toContain("ravi@example.com");
    row.mockRestore();
    await ravi.delete("/api/account").send({ password: "wrong" }).expect(403);
    await ravi.delete("/api/account").send({ password }).expect(200);
    await ravi.get("/api/auth/me").expect(401);
    const money = (await owner.get(`/api/trips/${trip.id}/money`)).body;
    expect(money.members).toMatchObject([{ balancePaise: -10000 }, { name: "Former member", active: false, balancePaise: 10000 }]);
  });

  it("stores what travellers report about a place", async () => {
    const agent = await signUp("Asha");
    const trip = await makeTrip(agent);
    const url = `/api/trips/${trip.id}/stops/${sightsOn(trip)[0].id}/facts`;
    await agent.put(url).send({ key: "toilet", value: "yes" }).expect(200);
    await agent.put(url).send({ key: "toilet", value: "maybe" }).expect(400);
    expect((await agent.get(url).expect(200)).body.facts).toMatchObject([{ key: "toilet", value: "yes", reports: 1, agree: 1 }]);
  });
});
