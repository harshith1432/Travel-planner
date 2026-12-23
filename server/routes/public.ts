import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import crypto from "crypto";
import { prisma } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { sendDueCheckIns } from "../trips/checkins.js";
import { publicView, serializeTrip } from "../trips/service.js";
import { HttpError, parse, z } from "../validate.js";

/** Pages that open from a link, for people who may not have an account. */
const router = Router();
router.use(rateLimit({ ...API_RATE_LIMIT, limit: 300 }));
router.use((_req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Cache-Control", "no-store");
  next();
});

async function liveLink(token: string, kind: "view" | "invite") {
  const link = await prisma.shareLink.findUnique({ where: { token }, include: { trip: { include: { user: { select: { name: true } } } } } });
  if (!link || link.kind !== kind || link.revokedAt || link.expiresAt < new Date()) throw new HttpError(404, "This link has expired or was turned off. Ask for a new one.");
  return link;
}

router.get("/trips/:token", async (req, res) => {
  const link = await liveLink(req.params.token, "view");
  res.json({ trip: publicView(await serializeTrip(link.tripId, "viewer")) });
});

router.get("/invites/:token", requireAuth, async (req: AuthedRequest, res) => {
  const { trip, role } = await liveLink(req.params.token, "invite");
  const guests = await prisma.tripMember.findMany({ where: { tripId: trip.id, userId: null, leftAt: null }, select: { id: true, name: true } });
  res.json({ destination: trip.destination, startDate: trip.startDate, durationDays: trip.durationDays, invitedBy: trip.user.name, role, guests });
});

router.post("/invites/:token/join", requireAuth, async (req: AuthedRequest, res) => {
  const { guestId } = parse(z.object({ guestId: z.string().nullish() }).strict(), req.body);
  const link = await liveLink(req.params.token, "invite");
  const { tripId, role } = link;
  const userId = req.userId!;
  const existing = await prisma.tripMember.findUnique({ where: { tripId_userId: { tripId, userId } } });
  if (existing) {
    if (existing.leftAt) await prisma.tripMember.update({ where: { id: existing.id }, data: { leftAt: null, role } });
  } else if (link.trip.userId !== userId) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    // Taking over a guest's place keeps the costs already shared with them.
    const claimed = guestId ? await prisma.tripMember.updateMany({ where: { id: guestId, tripId, userId: null, leftAt: null }, data: { userId, name: user.name, role } }) : null;
    if (claimed && !claimed.count) throw new HttpError(409, "Someone else already joined under that name.");
    if (!claimed) await prisma.tripMember.create({ data: { tripId, userId, name: user.name, role } });
  }
  res.json({ tripId });
});

async function checkInFor(token: string) {
  const checkIn = await prisma.checkIn.findUnique({ where: { contactToken: token }, include: { user: { select: { name: true } } } });
  if (!checkIn) throw new HttpError(404, "This link is not valid.");
  return checkIn;
}

router.get("/check-ins/:token", async (req, res) => {
  const { user, contactName, status, dueAt } = await checkInFor(req.params.token);
  res.json({ traveller: user.name, contactName, status, dueAt });
});

router.post("/check-ins/:token/answer", async (req, res) => {
  const { agree } = parse(z.object({ agree: z.boolean() }).strict(), req.body);
  const checkIn = await checkInFor(req.params.token);
  const { count } = await prisma.checkIn.updateMany({
    where: { id: checkIn.id, OR: [{ status: "awaiting_contact", dueAt: { gt: new Date() } }, ...(agree ? [] : [{ status: "active" }])] },
    data: { status: agree ? "active" : "declined" },
  });
  if (!count) throw new HttpError(409, "This check-in is no longer waiting for an answer.");
  res.json({ status: agree ? "active" : "declined" });
});

/** For an outside scheduler, because a free host sleeps and its own timer stops with it. */
router.post("/jobs/check-ins", async (req, res) => {
  const secret = process.env.JOB_SECRET;
  const given = req.get("authorization") ?? "";
  const hash = (value: string) => crypto.createHash("sha256").update(value).digest();
  if (!secret || !crypto.timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) throw new HttpError(404, "Not found.");
  res.json({ sent: await sendDueCheckIns() });
});

export default router;
