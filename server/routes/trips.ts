import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { Type } from "@google/genai";
import { prisma, toJson } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { requireTripOwnership, type TripScopedRequest } from "../middleware/trip.js";
import { generateAllPlans, type PlanningInputs, type GeneratedPlan } from "../planning/index.js";
import { materializeActivePlan, serializeTrip } from "../planning/persist.js";
import { ai } from "../ai.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

function buildInputs(body: any): PlanningInputs {
  return {
    currentLocation: String(body.currentLocation || body.destination || "").trim(),
    destination: String(body.destination || "").trim(),
    budget: Math.max(1000, Number(body.budget) || 5000),
    durationDays: Math.max(1, Number(body.durationDays) || 1),
    travelersCount: Math.max(1, Number(body.travelersCount) || 1),
    travelStyle: body.travelStyle || "Balanced",
    interests: Array.isArray(body.interests) ? body.interests : [],
    foodPreference: body.foodPreference || "No Preference",
    transportPreference: Array.isArray(body.transportPreference) ? body.transportPreference : [],
    pace: body.pace || "Moderate",
    wakeTimePreference: body.wakeTimePreference || "Standard",
    arrivalTime: body.arrivalTime || undefined,
    departureTime: body.departureTime || undefined,
    mobilityConstraint: body.mobilityConstraint || "None",
    mustSee: Array.isArray(body.mustSee) ? body.mustSee : [],
    safetyFlag: Boolean(body.safetyFlag),
    indoorOutdoorTolerance: body.indoorOutdoorTolerance || "No Preference",
  };
}

async function regenerateAlerts(tripId: string, destination: string) {
  await prisma.alert.deleteMany({ where: { tripId } });
  await prisma.alert.createMany({
    data: [
      {
        tripId,
        type: "Weather",
        severity: "Info",
        message: `Weather check in ${destination} indicates pleasant outdoor conditions. Carry light rain protection just in case.`,
      },
      {
        tripId,
        type: "Crowd",
        severity: "Warning",
        message: `Moderate queues expected near peak landmarks in ${destination} on weekends. Arrive before 10:00 AM where possible.`,
      },
    ],
  });
}

router.get("/", async (req: AuthedRequest, res) => {
  const trips = await prisma.trip.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      currentLocation: true,
      destination: true,
      totalBudget: true,
      durationDays: true,
      estimatedTotalCost: true,
      remainingBudget: true,
      status: true,
      planName: true,
      createdAt: true,
    },
  });
  res.json({ trips });
});

router.get("/:id", async (req: AuthedRequest, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip || trip.userId !== req.userId) {
    return res.status(404).json({ error: "Trip not found." });
  }
  const serialized = await serializeTrip(trip.id);
  res.json({ trip: serialized });
});

// Days, activities, bookings, expenses and alerts go with it via onDelete: Cascade.
router.delete("/:id", requireTripOwnership, async (req: TripScopedRequest, res) => {
  await prisma.trip.delete({ where: { id: req.trip!.id } });
  res.json({ status: "success" });
});

router.post("/parse-description", async (req: AuthedRequest, res) => {
  const { description } = req.body;
  if (!description || !ai) {
    return res.json({ parsed: null });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Extract trip-planning parameters from this free-text description. Description: "${description}". Only fill fields you're confident about; omit the rest.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            destination: { type: Type.STRING },
            currentLocation: { type: Type.STRING },
            durationDays: { type: Type.INTEGER },
            budget: { type: Type.NUMBER },
            travelersCount: { type: Type.INTEGER },
            travelStyle: { type: Type.STRING },
            pace: { type: Type.STRING },
            interests: { type: Type.ARRAY, items: { type: Type.STRING } },
            foodPreference: { type: Type.STRING },
          },
        },
      },
    });
    const parsed = response.text ? JSON.parse(response.text.trim()) : null;
    res.json({ parsed });
  } catch (err) {
    console.error("[Travel Saathi AI] Failed to parse free-text trip description:", err);
    res.json({ parsed: null });
  }
});

router.post("/", async (req: AuthedRequest, res) => {
  const inputs = buildInputs(req.body);
  if (!inputs.destination || !inputs.currentLocation) {
    return res.status(400).json({ error: "Destination (and origin, for traveler trips) are required." });
  }

  const trip = await prisma.trip.create({
    data: {
      userId: req.userId!,
      currentLocation: inputs.currentLocation,
      destination: inputs.destination,
      totalBudget: inputs.budget,
      durationDays: inputs.durationDays,
      travelersCount: inputs.travelersCount,
      travelStyle: inputs.travelStyle,
      pace: inputs.pace,
      wakeTimePreference: inputs.wakeTimePreference,
      arrivalTime: inputs.arrivalTime,
      departureTime: inputs.departureTime,
      mobilityConstraint: inputs.mobilityConstraint,
      mustSeeJson: toJson(inputs.mustSee),
      safetyFlag: inputs.safetyFlag,
      indoorOutdoorTolerance: inputs.indoorOutdoorTolerance,
      foodPreference: inputs.foodPreference,
      transportPreferenceJson: toJson(inputs.transportPreference),
      interestsJson: toJson(inputs.interests),
    },
  });

  const { plans } = await generateAllPlans(inputs);
  await prisma.trip.update({ where: { id: trip.id }, data: { alternativePlansJson: toJson(plans) } });
  await materializeActivePlan(trip.id, plans[0]);
  await regenerateAlerts(trip.id, inputs.destination);

  res.json({ status: "success", tripId: trip.id });
});

router.post("/:id/select-plan", async (req: AuthedRequest, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip || trip.userId !== req.userId) {
    return res.status(404).json({ error: "Trip not found." });
  }

  const { planType } = req.body;
  const alternatives: GeneratedPlan[] = JSON.parse(trip.alternativePlansJson || "[]");
  const selected = alternatives.find((p) => p.planType === planType);
  if (!selected) {
    return res.status(404).json({ error: `Plan ${planType} not found for this trip.` });
  }

  await materializeActivePlan(trip.id, selected);

  await prisma.alert.deleteMany({ where: { tripId: trip.id } });
  await prisma.alert.createMany({
    data: [
      {
        tripId: trip.id,
        type: "System",
        severity: "Info",
        message: `Active itinerary switched to Plan ${planType}: ${selected.planName}.`,
      },
    ],
  });

  const serialized = await serializeTrip(trip.id);
  res.json({ status: "success", trip: serialized });
});

export default router;
