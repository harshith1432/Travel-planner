import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma, toJson } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { requireTripOwnership, type TripScopedRequest } from "../middleware/trip.js";

const router = Router({ mergeParams: true });
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);
router.use("/trips/:tripId/bookings", requireTripOwnership);
router.use("/trips/:tripId/expenses", requireTripOwnership);

router.get("/trips/:tripId/bookings", async (req: TripScopedRequest, res) => {
  const bookings = await prisma.booking.findMany({ where: { tripId: req.trip!.id }, orderBy: { bookingTime: "desc" } });
  res.json({ bookings });
});

router.post("/trips/:tripId/bookings", async (req: TripScopedRequest, res) => {
  const { type, title, provider, cost, bookingLinkUrl, activityId } = req.body;
  if (!type || !title || cost === undefined) {
    return res.status(400).json({ error: "type, title, and cost are required." });
  }

  const trip = req.trip!;
  const booking = await prisma.booking.create({
    data: {
      userId: req.userId!,
      tripId: trip.id,
      type,
      title,
      provider: provider || "External provider",
      referenceNumber: `TS-${String(type).toUpperCase().slice(0, 3)}-${Date.now()}`,
      cost: Number(cost),
      detailsJson: toJson({ note: "Opened on the provider's site for you to complete booking." }),
      status: "Planned",
      bookingLinkUrl: bookingLinkUrl || null,
    },
  });

  await prisma.expense.create({
    data: {
      userId: req.userId!,
      tripId: trip.id,
      title: `Planned: ${title}`,
      amount: Number(cost),
      category: type === "Hotel" ? "Hotel" : type === "Activity" ? "Tickets" : "Transport",
      paymentMethod: "UPI",
    },
  });

  if (activityId) {
    await prisma.activity.update({
      where: { id: activityId },
      data: { bookingStatus: "booked", bookingId: booking.id },
    }).catch(() => {});
  }

  await prisma.trip.update({
    where: { id: trip.id },
    data: { remainingBudget: Math.max(0, trip.remainingBudget - Number(cost)) },
  });

  res.json({ status: "success", booking });
});

router.get("/trips/:tripId/expenses", async (req: TripScopedRequest, res) => {
  const expenses = await prisma.expense.findMany({ where: { tripId: req.trip!.id }, orderBy: { timestamp: "desc" } });
  res.json({ expenses });
});

router.post("/trips/:tripId/expenses", async (req: TripScopedRequest, res) => {
  const { title, amount, category, paymentMethod } = req.body;
  if (!title || !amount || !category) {
    return res.status(400).json({ error: "title, amount, and category are required." });
  }

  const expense = await prisma.expense.create({
    data: {
      userId: req.userId!,
      tripId: req.trip!.id,
      title,
      amount: Number(amount),
      category,
      paymentMethod: paymentMethod || "Cash",
    },
  });

  res.json({ status: "success", expense });
});

export default router;
