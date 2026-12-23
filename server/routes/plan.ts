import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma, toJson } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { refreshWeather } from "../trips/alerts.js";
import { requireTrip, type TripRequest } from "../trips/access.js";
import type { LegTimes } from "../trips/inputs.js";
import {
  candidatesFor, edit, findDay, findStop, loadTrip, regenerateDay, retimeAll, savingsOf, serializeTrip, setStops, stopsOf, swapOptions, swapStop, usedPlaceIds,
} from "../trips/service.js";
import { stayFor } from "../planning/cost.js";
import { stopFromPlace, type Stop } from "../planning/schedule.js";
import type { StayTier } from "../planning/types.js";
import { HttpError, parse, z } from "../validate.js";
import { isDate } from "../../shared/dates.js";
import { randomUUID } from "crypto";

/** Edits to the plan of one trip. Each one can be undone. */
const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

const canEdit = requireTrip("editor");
const reply = async (req: TripRequest) => ({ trip: await serializeTrip(req.trip!.id, req.member!.role) });
const dayNumber = z.number().int().min(1).max(30);

router.get("/:id/places", requireTrip("viewer"), async (req: TripRequest, res) => {
  const loaded = await loadTrip(req.trip!.id);
  const day = findDay(loaded, parse(z.object({ day: z.coerce.number().int() }), req.query).day);
  res.json({ places: candidatesFor(loaded, day).map((p) => ({ id: p.id, name: p.name, category: p.category, fee: p.fee, openingHours: p.openingHours, manySteps: p.manySteps })) });
});

const newStopSchema = z.union([
  z.object({ dayNumber, placeId: z.string().min(1) }).strict(),
  z.object({ dayNumber, name: z.string().trim().min(1).max(120), minutes: z.number().int().min(10).max(600), cost: z.number().min(0).max(1_000_000).nullable() }).strict(),
]);

router.post("/:id/stops", canEdit, async (req: TripRequest, res) => {
  const body = parse(newStopSchema, req.body);
  await edit(req.trip!.id, "Stop added", async (db, loaded) => {
    const day = findDay(loaded, body.dayNumber);
    const places = loaded.destination?.places ?? [];
    let stop: Stop;
    if ("placeId" in body) {
      const place = places.find((p) => p.id === body.placeId);
      if (!place) throw new HttpError(404, "That place is not on the list for this destination.");
      if (usedPlaceIds(loaded).has(place.id)) throw new HttpError(409, "That place is already in your plan.");
      stop = { ...stopFromPlace(place), isUserAdded: true };
    } else {
      stop = {
        id: randomUUID(), placeId: null, name: body.name, label: body.name, type: "Leisure", cost: body.cost, minutes: body.minutes, openingHours: null, closedDays: [],
        indoor: false, popularity: null, point: null, isLocked: false, isUserAdded: true,
      };
    }
    await setStops(db, loaded, day, [...stopsOf(day, places), stop]);
  });
  res.status(201).json(await reply(req));
});

const stopPatch = z
  .object({
    isLocked: z.boolean(), completed: z.boolean(), isBooked: z.boolean(), bookingReference: z.string().trim().max(80).nullable(),
    durationMinutes: z.number().int().min(10).max(600), cost: z.number().min(0).max(1_000_000).nullable(),
  })
  .partial()
  .strict();

router.patch("/:id/stops/:stopId", canEdit, async (req: TripRequest, res) => {
  const { completed, isBooked, bookingReference, ...fields } = parse(stopPatch, req.body);
  const belongs = await prisma.activity.findFirst({ where: { id: req.params.stopId, day: { tripId: req.trip!.id } } });
  if (!belongs) throw new HttpError(404, "That stop is no longer in the plan.");
  const data = {
    ...fields,
    ...(completed !== undefined ? { completedAt: completed ? new Date() : null } : {}),
    ...(isBooked !== undefined ? { bookingStatus: isBooked ? "booked" : "not_required" } : {}),
    ...(bookingReference !== undefined ? { bookingId: bookingReference } : {}),
  };
  if (fields.durationMinutes !== undefined || fields.cost !== undefined) {
    await edit(req.trip!.id, "Stop changed", async (db) => {
      await db.activity.update({ where: { id: belongs.id }, data });
      await retimeAll(db, req.trip!.id);
    });
  } else {
    // Marks do not move anything, so they are not worth an undo step.
    await prisma.activity.update({ where: { id: belongs.id }, data });
  }
  res.json(await reply(req));
});

router.delete("/:id/stops/:stopId", canEdit, async (req: TripRequest, res) => {
  await edit(req.trip!.id, "Stop removed", async (db, loaded) => {
    const { day, stops, index } = findStop(loaded, req.params.stopId);
    await setStops(db, loaded, day, stops.filter((_, i) => i !== index));
  });
  res.json(await reply(req));
});

router.post("/:id/stops/:stopId/move", canEdit, async (req: TripRequest, res) => {
  const target = parse(z.object({ dayNumber, index: z.number().int().min(0).max(50) }).strict(), req.body);
  await edit(req.trip!.id, "Stop moved", async (db, loaded) => {
    const { day, stops, index } = findStop(loaded, req.params.stopId);
    const [stop] = stops.splice(index, 1);
    if (day.dayNumber === target.dayNumber) {
      stops.splice(target.index, 0, stop);
      await setStops(db, loaded, day, stops);
      return;
    }
    const other = findDay(loaded, target.dayNumber);
    const others = stopsOf(other, loaded.destination?.places ?? []);
    others.splice(target.index, 0, stop);
    // The new day first: that moves the row, so tidying the old day cannot delete it.
    await setStops(db, loaded, other, others);
    await setStops(db, loaded, day, stops);
  });
  res.json(await reply(req));
});

router.get("/:id/stops/:stopId/swaps", canEdit, async (req: TripRequest, res) => {
  res.json({ options: swapOptions(await loadTrip(req.trip!.id), req.params.stopId) });
});

router.post("/:id/stops/:stopId/swap", canEdit, async (req: TripRequest, res) => {
  const { placeId } = parse(z.object({ placeId: z.string().min(1) }).strict(), req.body);
  await edit(req.trip!.id, "Stop swapped", (db, loaded) => swapStop(db, loaded, req.params.stopId, placeId));
  res.json(await reply(req));
});

router.post("/:id/days/:day/improve", canEdit, async (req: TripRequest, res) => {
  await edit(req.trip!.id, `Day ${Number(req.params.day)} improved`, (db, loaded) => regenerateDay(db, loaded, Number(req.params.day)));
  res.json(await reply(req));
});

router.post("/:id/savings", canEdit, async (req: TripRequest, res) => {
  const { savingId } = parse(z.object({ savingId: z.string().min(1) }).strict(), req.body);
  await edit(req.trip!.id, "Saving applied", async (db, loaded) => {
    const saving = savingsOf(loaded).find((s) => s.id === savingId);
    if (!saving) throw new HttpError(409, "The plan has changed and this saving no longer applies.");
    if (saving.kind === "swap") await swapStop(db, loaded, saving.activityId!, saving.placeId!);
    else await db.trip.update({ where: { id: loaded.trip.id }, data: { hotelOptionsJson: toJson([stayFor(saving.to as StayTier)]) } });
  });
  res.json(await reply(req));
});

// ---------------------------------------------------------------- weather and warnings

router.post("/:id/weather", requireTrip("viewer"), async (req: TripRequest, res) => {
  const updated = await refreshWeather(req.trip!.id);
  res.json({ ...(await reply(req)), updated });
});

router.post("/:id/alerts/:alertId/:action(accept|dismiss)", canEdit, async (req: TripRequest, res) => {
  const alert = await prisma.alert.findFirst({ where: { id: req.params.alertId, tripId: req.trip!.id } });
  if (!alert) throw new HttpError(404, "That warning is no longer active.");
  if (req.params.action === "accept") {
    const { affectedActivityId, alternativePlaceId } = alert;
    if (!affectedActivityId || !alternativePlaceId) throw new HttpError(409, "This warning has no suggested change.");
    await edit(req.trip!.id, "Changed because of the weather", (db, loaded) => swapStop(db, loaded, affectedActivityId, alternativePlaceId));
  }
  await prisma.alert.update({ where: { id: alert.id }, data: { isApplied: true } });
  res.json(await reply(req));
});

// ---------------------------------------------------------------- trains, buses and flights

const localTime = z.string().refine((v) => /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(v) && isDate(v.slice(0, 10)), "Use a real date and time.").nullable();
const times = { mode: z.enum(["Train", "Bus", "Flight", "Car"]), number: z.string().trim().max(60), departAt: localTime, arriveAt: localTime, cost: z.number().min(0).max(10_000_000) };
const inOrder = (leg: { departAt: string | null; arriveAt: string | null }) => !leg.departAt || !leg.arriveAt || leg.departAt < leg.arriveAt;
const ORDER_MESSAGE = "The arrival must be after the departure.";
const legSchema = z
  .object({
    ...times,
    direction: z.enum(["outbound", "return"]),
    fromPlace: z.string().trim().min(1).max(80),
    toPlace: z.string().trim().min(1).max(80),
    status: z.enum(["planned", "waitlisted", "confirmed", "failed"]),
    decideBy: z.string().refine(isDate, "Use a real date.").nullable(),
    backup: z.object(times).strict().refine(inOrder, ORDER_MESSAGE).nullable(),
    usingBackup: z.boolean(),
  })
  .strict()
  .refine(inOrder, ORDER_MESSAGE)
  .refine((leg) => !leg.usingBackup || leg.backup, "Add a Plan B before switching to it.");

router.put("/:id/legs/:direction(outbound|return)", canEdit, async (req: TripRequest, res) => {
  const { backup, ...leg } = parse(legSchema, { ...req.body, direction: req.params.direction });
  await edit(req.trip!.id, "Travel details changed", async (db, { trip }) => {
    const data = { ...leg, backupJson: toJson(backup satisfies LegTimes | null) };
    const existing = await db.intercityLeg.findFirst({ where: { tripId: trip.id, direction: leg.direction } });
    if (existing) await db.intercityLeg.update({ where: { id: existing.id }, data });
    else await db.intercityLeg.create({ data: { ...data, tripId: trip.id } });
    await retimeAll(db, trip.id);
  });
  res.json(await reply(req));
});

router.delete("/:id/legs/:direction(outbound|return)", canEdit, async (req: TripRequest, res) => {
  await edit(req.trip!.id, "Travel details removed", async (db, { trip }) => {
    await db.intercityLeg.deleteMany({ where: { tripId: trip.id, direction: req.params.direction } });
    await retimeAll(db, trip.id);
  });
  res.json(await reply(req));
});

// ---------------------------------------------------------------- what travellers report

const FACTS = { steps: ["none", "few", "many"], toilet: ["yes", "no"], wheelchair: ["yes", "no"], seating: ["yes", "no"] } as const;

router.get("/:id/stops/:stopId/facts", requireTrip("viewer"), async (req: TripRequest, res) => {
  const { row } = findStop(await loadTrip(req.trip!.id), req.params.stopId);
  const facts = row.placeId ? await prisma.placeFact.findMany({ where: { placeId: row.placeId }, orderBy: { createdAt: "desc" } }) : [];
  const summary = Object.keys(FACTS).flatMap((key) => {
    const reports = facts.filter((f) => f.key === key);
    if (!reports.length) return [];
    // The newest report is shown with its date; how many people agree is shown next to it.
    return [{ key, value: reports[0].value, reportedAt: reports[0].createdAt, agree: reports.filter((f) => f.value === reports[0].value).length, reports: reports.length }];
  });
  res.json({ facts: summary });
});

router.put("/:id/stops/:stopId/facts", requireTrip("viewer"), async (req: TripRequest, res) => {
  const { key, value } = parse(z.object({ key: z.enum(["steps", "toilet", "wheelchair", "seating"]), value: z.string() }).strict(), req.body);
  if (!(FACTS[key] as readonly string[]).includes(value)) throw new HttpError(400, "Choose one of the answers.");
  const { row } = findStop(await loadTrip(req.trip!.id), req.params.stopId);
  if (!row.placeId) throw new HttpError(409, "You can only report on places from the list.");
  const where = { placeId_userId_key: { placeId: row.placeId, userId: req.userId!, key } };
  await prisma.placeFact.upsert({ where, create: { placeId: row.placeId, userId: req.userId!, key, value }, update: { value, createdAt: new Date() } });
  res.json({ status: "success" });
});

export default router;
