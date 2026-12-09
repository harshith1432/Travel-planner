import { Router } from "express";
import { prisma, fromJson, toJson } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { requireTripOwnership, type TripScopedRequest } from "../middleware/trip.js";
import type { BudgetSuggestion } from "../planning/types.js";

const router = Router({ mergeParams: true });
router.use("/trips/:tripId/alerts/:alertId/apply", requireAuth, requireTripOwnership);
router.use("/trips/:tripId/budget/apply-savings", requireAuth, requireTripOwnership);

router.post("/trips/:tripId/alerts/:alertId/apply", async (req: TripScopedRequest, res) => {
  const alert = await prisma.alert.findUnique({ where: { id: req.params.alertId } });
  if (!alert || alert.tripId !== req.trip!.id) {
    return res.status(404).json({ error: "Alert not found." });
  }

  await prisma.alert.update({ where: { id: alert.id }, data: { isApplied: true } });

  if (alert.affectedActivityId && alert.suggestedAlternative) {
    const activity = await prisma.activity.findUnique({ where: { id: alert.affectedActivityId } });
    if (activity) {
      const newCost = Math.min(activity.cost, 40);
      await prisma.activity.update({
        where: { id: activity.id },
        data: {
          activity: `Weather-safe alternative: visit the indoor ${alert.suggestedAlternative}`,
          location: alert.suggestedAlternative,
          cost: newCost,
          expectedCrowd: "Medium",
          weatherConstraint: "Optimized for rainy weather",
        },
      });
      await recomputeTripTotals(req.trip!.id);
    }
  }

  res.json({ status: "success" });
});

router.post("/trips/:tripId/budget/apply-savings", async (req: TripScopedRequest, res) => {
  const { suggestionText } = req.body;
  const trip = req.trip!;

  const budgetOpt = fromJson<{ appliedSavings: number; remainingDifference: number; suggestions: BudgetSuggestion[] }>(
    trip.budgetOptimizationJson,
    { appliedSavings: 0, remainingDifference: 0, suggestions: [] }
  );

  const suggestion = budgetOpt.suggestions.find((s) => s.suggestionText === suggestionText && !s.isApplied);
  if (!suggestion) {
    return res.status(404).json({ error: "Savings suggestion not found or already applied." });
  }

  suggestion.isApplied = true;
  budgetOpt.appliedSavings += suggestion.originalCost - suggestion.optimizedCost;

  const days = await prisma.day.findMany({ where: { tripId: trip.id }, include: { activities: true } });
  for (const day of days) {
    for (const act of day.activities) {
      if (act.type === suggestion.itemCategory && act.cost > suggestion.optimizedCost) {
        await prisma.activity.update({
          where: { id: act.id },
          data: {
            activity: `Budget swap: ${suggestion.alternativeItemName}`,
            location: suggestion.alternativeItemName,
            cost: suggestion.optimizedCost,
          },
        });
      }
    }
  }

  await prisma.trip.update({ where: { id: trip.id }, data: { budgetOptimizationJson: toJson(budgetOpt) } });
  await recomputeTripTotals(trip.id);

  res.json({ status: "success" });
});

async function recomputeTripTotals(tripId: string) {
  const days = await prisma.day.findMany({ where: { tripId }, include: { activities: true } });
  const total = days.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.cost, 0), 0);
  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip) return;
  const hotelCost = fromJson<{ pricePerNight: number }[]>(trip.hotelOptionsJson, []).reduce((s, h) => s + (h.pricePerNight || 0), 0) * Math.max(1, trip.durationDays - 1);
  const estimatedTotalCost = Math.floor(total + hotelCost);
  await prisma.trip.update({
    where: { id: tripId },
    data: {
      estimatedTotalCost,
      remainingBudget: Math.max(0, trip.totalBudget - estimatedTotalCost),
    },
  });
}

export default router;
