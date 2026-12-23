import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma, toJson, fromJson } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { AI_RATE_LIMIT, API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { CURATED_DESTINATIONS } from "../places/curated.js";
import { getDestination } from "../places/index.js";
import { checkFeasibility } from "../planning/feasibility.js";
import { generateAllPlans, type GeneratedPlan } from "../planning/index.js";
import { parseRequest } from "../planning/parse.js";
import { stayFor, STAY_TIERS } from "../planning/cost.js";
import type { StayTier } from "../planning/types.js";
import { buildCalendar } from "../trips/calendar.js";
import { ensureOwner, requireTrip, type TripRequest } from "../trips/access.js";
import { comfortSchema, inputsFromForm, tripSchema } from "../trips/inputs.js";
import { edit, loadTrip, readStay, refreshTotals, retimeAll, serializeTrip, undo, writePlan } from "../trips/service.js";
import { HttpError, parse, z } from "../validate.js";
import { isDate, todayInIndia } from "../../shared/dates.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);
const planningLimiter = rateLimit(AI_RATE_LIMIT);

const reply = async (req: TripRequest) => ({ trip: await serializeTrip(req.trip!.id, req.member!.role) });

router.get("/", async (req: AuthedRequest, res) => {
  const trips = await prisma.trip.findMany({
    where: { OR: [{ userId: req.userId }, { members: { some: { userId: req.userId, leftAt: null } } }] },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, userId: true, currentLocation: true, destination: true, startDate: true, totalBudget: true, durationDays: true, travelersCount: true,
      estimatedTotalCost: true, planName: true, createdAt: true,
    },
  });
  res.json({ trips: trips.map(({ userId, ...trip }) => ({ ...trip, isOwner: userId === req.userId })) });
});

router.get("/destinations", (_req, res) => {
  res.json({ destinations: CURATED_DESTINATIONS.map((d) => ({ name: d.name, places: d.places.length })) });
});

router.post("/parse-description", planningLimiter, async (req, res) => {
  const { description } = parse(z.object({ description: z.string().trim().min(3, "Write a few words about your trip.").max(1000) }), req.body);
  res.json({ parsed: await parseRequest(description) });
});

router.post("/check", planningLimiter, async (req, res) => {
  const inputs = inputsFromForm(parse(tripSchema, req.body));
  res.json(checkFeasibility(inputs, await getDestination(inputs.destination)));
});

router.post("/", planningLimiter, async (req: AuthedRequest, res) => {
  const form = parse(tripSchema, req.body);
  const inputs = inputsFromForm(form);
  const { plans, source, destination } = await generateAllPlans(inputs);
  if (!plans.length || !destination) {
    throw new HttpError(422, `We have no reliable places for "${form.destination}" yet, so we cannot make a plan. Check the spelling or try a nearby city.`);
  }

  const trip = await prisma.trip.create({
    data: {
      userId: req.userId!,
      currentLocation: inputs.currentLocation,
      destination: inputs.destination,
      startDate: inputs.startDate,
      durationDays: inputs.durationDays,
      travelersCount: inputs.travelersCount,
      roomsCount: inputs.roomsCount,
      totalBudget: inputs.budget,
      hasStay: inputs.hasStay,
      travelStyle: inputs.travelStyle,
      hotelPreference: inputs.hotelPreference,
      pace: inputs.pace,
      wakeTimePreference: inputs.wakeTimePreference,
      arrivalTime: form.arrivalTime ?? null,
      departureTime: form.departureTime ?? null,
      mustSeeJson: toJson(inputs.mustSee),
      niceToSeeJson: toJson(inputs.niceToSee),
      safetyFlag: inputs.safetyFlag,
      indoorOutdoorTolerance: inputs.indoorOutdoorTolerance,
      interestsJson: toJson(inputs.interests),
      comfortJson: toJson(inputs.comfort),
      alternativePlansJson: toJson(plans),
    },
  });
  await ensureOwner(trip);
  await prisma.$transaction(async (db) => {
    await writePlan(db, trip.id, plans[0], source);
    await refreshTotals(db, trip.id);
  }, { timeout: 20_000 });
  res.status(201).json({ tripId: trip.id });
});

router.get("/:id", requireTrip("viewer"), async (req: TripRequest, res) => {
  res.json(await reply(req));
});

const settingsSchema = z
  .object({
    startDate: z.string().refine(isDate, "Use a real date.").refine((d) => d >= todayInIndia(), "Choose today or a later date.").nullable(),
    travelersCount: z.number().int().min(1).max(30),
    roomsCount: z.number().int().min(1).max(20),
    totalBudget: z.number().min(500).max(10_000_000),
    hasStay: z.boolean(),
    comfort: comfortSchema,
    wakeTimePreference: z.enum(["Early", "Standard", "Late"]),
    pace: z.enum(["Relaxed", "Moderate", "Packed"]),
    safetyFlag: z.boolean(),
    /** What the traveller really pays, or null to go back to an estimate. */
    stay: z.object({ tier: z.enum(Object.keys(STAY_TIERS) as [StayTier, ...StayTier[]]), name: z.string().trim().max(120).nullable(), pricePerNight: z.number().min(0).max(1_000_000).nullable() }),
  })
  .partial()
  .strict();

router.patch("/:id", requireTrip("editor"), async (req: TripRequest, res) => {
  const { comfort, stay, ...fields } = parse(settingsSchema, req.body);
  await edit(req.trip!.id, "Trip settings changed", async (db, { inputs }) => {
    // Others do not see the owner's allergies and reminders, so their form must not erase them.
    if (comfort && req.member!.role !== "owner") Object.assign(comfort, { allergies: inputs.comfort.allergies, reminders: inputs.comfort.reminders });
    await db.trip.update({
      where: { id: req.trip!.id },
      data: {
        ...fields,
        ...(comfort ? { comfortJson: toJson(comfort) } : {}),
        ...(stay
          ? { hasStay: false, hotelOptionsJson: toJson([stay.pricePerNight === null ? { ...stayFor(stay.tier), name: stay.name } : { tier: stay.tier, low: stay.pricePerNight, high: stay.pricePerNight, name: stay.name, isActualPrice: true }]) }
          : {}),
      },
    });
    await retimeAll(db, req.trip!.id);
  });
  res.json(await reply(req));
});

/** Makes five new plans from the trip's current settings. Undo brings the old plan back. */
router.post("/:id/replan", planningLimiter, requireTrip("editor"), async (req: TripRequest, res) => {
  const { inputs, trip } = await loadTrip(req.trip!.id);
  const { plans, source } = await generateAllPlans(inputs);
  if (!plans.length) throw new HttpError(422, `We have no reliable places for "${trip.destination}" yet, so we cannot make a new plan.`);
  await edit(trip.id, "New plans made", async (db) => {
    const stay = readStay(trip);
    await db.trip.update({ where: { id: trip.id }, data: { alternativePlansJson: toJson(plans) } });
    // A stay the traveller already chose is a fact, not part of the suggestion.
    await writePlan(db, trip.id, stay?.isActualPrice ? { ...plans[0], stay } : plans[0], source);
  });
  res.json(await reply(req));
});

router.post("/:id/select-plan", requireTrip("editor"), async (req: TripRequest, res) => {
  const { planType } = parse(z.object({ planType: z.enum(["A", "B", "C", "D", "E"]) }), req.body);
  const plan = fromJson<GeneratedPlan[]>(req.trip!.alternativePlansJson, []).find((p) => p.planType === planType);
  if (!plan || req.trip!.planSource === "legacy") throw new HttpError(404, "That plan is not available for this trip.");
  await edit(req.trip!.id, `Switched to "${plan.planName}"`, async (db) => {
    const stay = readStay(req.trip!);
    await writePlan(db, req.trip!.id, stay?.isActualPrice ? { ...plan, stay } : plan);
    // Dates, arrival or needs may have changed since the alternatives were made.
    await retimeAll(db, req.trip!.id);
  });
  res.json(await reply(req));
});

router.post("/:id/undo", requireTrip("editor"), async (req: TripRequest, res) => {
  const undone = await undo(req.trip!.id);
  if (!undone) throw new HttpError(409, "There is nothing to undo.");
  res.json({ ...(await reply(req)), undone });
});

router.get("/:id/calendar.ics", requireTrip("viewer"), async (req: TripRequest, res) => {
  const trip = await serializeTrip(req.trip!.id, req.member!.role);
  if (!trip.startDate) throw new HttpError(409, "Choose the trip dates first.");
  res.type("text/calendar").attachment("trip.ics").send(buildCalendar(trip));
});

// Everything that belongs to the trip goes with it via onDelete: Cascade.
router.delete("/:id", requireTrip("owner"), async (req: TripRequest, res) => {
  await prisma.trip.delete({ where: { id: req.trip!.id } });
  res.json({ status: "success" });
});

export default router;
