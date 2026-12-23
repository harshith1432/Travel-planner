import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { prisma } from "../db.js";
import { requireAuth, SESSION_COOKIE, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT, CREDENTIAL_RATE_LIMIT } from "../middleware/rateLimit.js";
import { HttpError, parse, z } from "../validate.js";
import { COOKIE_OPTIONS, publicUser } from "./auth.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

router.patch("/", async (req: AuthedRequest, res) => {
  const data = parse(z.object({ name: z.string().trim().min(1).max(80), language: z.enum(["en", "hi"]) }).partial().strict(), req.body);
  res.json({ user: publicUser(await prisma.user.update({ where: { id: req.userId! }, data })) });
});

/** Everything stored about the user, without the password hash or other people's private answers. */
router.get("/export", async (req: AuthedRequest, res) => {
  const userId = req.userId!;
  const [user, trips, memberships, checkIns, placeFacts] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { safety: true } }),
    prisma.trip.findMany({
      where: { userId },
      include: { days: { include: { activities: true } }, legs: true, expenses: { include: { shares: true } }, settlements: true, polls: true, members: { select: { id: true, name: true, role: true } } },
    }),
    prisma.tripMember.findMany({ where: { userId }, include: { votes: true, shares: true, expensesPaid: true } }),
    prisma.checkIn.findMany({ where: { userId }, omit: { contactToken: true } }),
    prisma.placeFact.findMany({ where: { userId } }),
  ]);
  const { passwordHash: _passwordHash, sessionVersion: _sessionVersion, ...profile } = user;
  res.attachment("travel-saathi-data.json").json({ exportedAt: new Date().toISOString(), profile, trips, memberships, checkIns, placeFacts });
});

router.delete("/", rateLimit(CREDENTIAL_RATE_LIMIT), async (req: AuthedRequest, res) => {
  const { password } = parse(z.object({ password: z.string().min(1, "Enter your password.") }), req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId! } });
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(403, "That password is not correct.");
  await prisma.$transaction([
    // In other people's trips only the amounts stay, so their balances still add up.
    prisma.tripMember.updateMany({ where: { userId: user.id }, data: { name: "Former member", prefsJson: "null", leftAt: new Date() } }),
    prisma.placeFact.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
  res.json({ status: "success" });
});

export default router;
