import { prisma, toJson, fromJson } from "../db.js";
import type { GeneratedPlan } from "./types.js";

export async function materializeActivePlan(tripId: string, plan: GeneratedPlan) {
  await prisma.day.deleteMany({ where: { tripId } });

  for (const day of plan.dayByDay) {
    await prisma.day.create({
      data: {
        tripId,
        dayNumber: day.dayNumber,
        title: day.title,
        date: day.date,
        activities: {
          create: day.activities.map((act) => ({
            time: act.time,
            activity: act.activity,
            location: act.location,
            cost: act.cost,
            duration: act.duration,
            type: act.type,
            walkingDistanceMeters: act.walkingDistanceMeters ?? null,
            expectedCrowd: act.expectedCrowd ?? null,
            weatherConstraint: act.weatherConstraint ?? null,
            bookingStatus: act.bookingStatus || "not_required",
            openingHours: act.openingHours ?? null,
            transportFromPreviousJson: toJson(act.transportFromPrevious ?? null),
            bufferMinutesAfter: act.bufferMinutesAfter ?? 0,
            warning: act.warning ?? null,
            lat: act.lat ?? null,
            lon: act.lon ?? null,
          })),
        },
      },
    });
  }

  await prisma.trip.update({
    where: { id: tripId },
    data: {
      planType: plan.planType,
      planName: plan.planName,
      estimatedTotalCost: plan.estimatedTotalCost,
      remainingBudget: plan.remainingBudget,
      walkingDistanceKm: plan.walkingDistanceKm,
      attractionsCount: plan.attractionsCount,
      prosJson: toJson(plan.pros),
      consJson: toJson(plan.cons),
      overallScore: plan.overallScore,
      recommendedTransport: plan.recommendedTransport,
      transportOptionsJson: toJson(plan.transportOptions),
      hotelOptionsJson: toJson(plan.hotelOptions),
      budgetOptimizationJson: toJson(plan.budgetOptimization),
    },
  });
}

export async function serializeTrip(tripId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      days: { orderBy: { dayNumber: "asc" }, include: { activities: true } },
      alerts: { orderBy: { timestamp: "desc" } },
    },
  });
  if (!trip) return null;

  return {
    id: trip.id,
    currentLocation: trip.currentLocation,
    destination: trip.destination,
    totalBudget: trip.totalBudget,
    durationDays: trip.durationDays,
    travelersCount: trip.travelersCount,
    travelStyle: trip.travelStyle,
    pace: trip.pace,
    wakeTimePreference: trip.wakeTimePreference,
    arrivalTime: trip.arrivalTime,
    departureTime: trip.departureTime,
    mobilityConstraint: trip.mobilityConstraint,
    mustSee: fromJson<string[]>(trip.mustSeeJson, []),
    safetyFlag: trip.safetyFlag,
    indoorOutdoorTolerance: trip.indoorOutdoorTolerance,
    foodPreference: trip.foodPreference,
    hotelPreference: trip.hotelPreference,
    transportPreference: fromJson<string[]>(trip.transportPreferenceJson, []),
    interests: fromJson<string[]>(trip.interestsJson, []),
    planType: trip.planType,
    planName: trip.planName,
    estimatedTotalCost: trip.estimatedTotalCost,
    remainingBudget: trip.remainingBudget,
    walkingDistanceKm: trip.walkingDistanceKm,
    attractionsCount: trip.attractionsCount,
    pros: fromJson<string[]>(trip.prosJson, []),
    cons: fromJson<string[]>(trip.consJson, []),
    overallScore: trip.overallScore,
    recommendedTransport: trip.recommendedTransport,
    transportOptions: fromJson(trip.transportOptionsJson, []),
    hotelOptions: fromJson(trip.hotelOptionsJson, []),
    budgetOptimization: fromJson(trip.budgetOptimizationJson, { appliedSavings: 0, remainingDifference: 0, suggestions: [] }),
    alternativePlans: fromJson(trip.alternativePlansJson, []),
    status: trip.status,
    createdAt: trip.createdAt,
    dayByDay: trip.days.map((day) => ({
      dayNumber: day.dayNumber,
      title: day.title,
      date: day.date,
      activities: day.activities.map((act) => ({
        id: act.id,
        time: act.time,
        activity: act.activity,
        location: act.location,
        cost: act.cost,
        duration: act.duration,
        type: act.type,
        walkingDistanceMeters: act.walkingDistanceMeters,
        expectedCrowd: act.expectedCrowd,
        weatherConstraint: act.weatherConstraint,
        bookingStatus: act.bookingStatus,
        bookingId: act.bookingId,
        openingHours: act.openingHours,
        transportFromPrevious: fromJson(act.transportFromPreviousJson, null),
        bufferMinutesAfter: act.bufferMinutesAfter,
        warning: act.warning,
        lat: act.lat,
        lon: act.lon,
      })),
    })),
    alerts: trip.alerts.map((a) => ({
      id: a.id,
      type: a.type,
      severity: a.severity,
      message: a.message,
      affectedActivityId: a.affectedActivityId,
      suggestedAlternative: a.suggestedAlternative,
      timestamp: a.timestamp,
      isApplied: a.isApplied,
    })),
  };
}
