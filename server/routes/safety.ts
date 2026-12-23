import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import crypto from "crypto";
import { prisma, toJson, fromJson } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { askContact, checkInsEnabled } from "../trips/checkins.js";
import { HttpError, parse, z } from "../validate.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

const DAY_MS = 86_400_000;
const MAX_CHECK_INS_PER_DAY = 5;

const contactSchema = z.object({ name: z.string().trim().min(1, "Enter a name.").max(80), phone: z.string().trim().regex(/^\+?[\d\s-]{3,20}$/, "Enter a phone number.") }).strict();

async function safetyOf(userId: string) {
  const [profile, checkIns] = await Promise.all([
    prisma.safetyProfile.findUnique({ where: { userId } }),
    prisma.checkIn.findMany({ where: { userId, createdAt: { gt: new Date(Date.now() - 30 * DAY_MS) } }, orderBy: { createdAt: "desc" }, take: 10, omit: { contactToken: true, userId: true } }),
  ]);
  // Older accounts also stored public helplines here; those are now built into the screen.
  const contacts = fromJson<{ name: string; phone: string; type?: string }[]>(profile?.contactsJson, []).filter((c) => !c.type).map(({ name, phone }) => ({ name, phone }));
  return { contacts, checkIns, checkInsEnabled: checkInsEnabled() };
}

router.get("/", async (req: AuthedRequest, res) => {
  res.json(await safetyOf(req.userId!));
});

router.put("/contacts", async (req: AuthedRequest, res) => {
  const { contacts } = parse(z.object({ contacts: z.array(contactSchema).max(5) }).strict(), req.body);
  const contactsJson = toJson(contacts);
  await prisma.safetyProfile.upsert({ where: { userId: req.userId! }, create: { userId: req.userId!, contactsJson }, update: { contactsJson } });
  res.json(await safetyOf(req.userId!));
});

const checkInSchema = z
  .object({
    contactName: z.string().trim().min(1, "Enter a name.").max(80),
    contactEmail: z.email("Enter a valid email address."),
    dueAt: z.coerce.date(),
    note: z.string().trim().max(500).default(""),
    lat: z.number().min(-90).max(90).nullish(),
    lon: z.number().min(-180).max(180).nullish(),
  })
  .strict();

const checkDue = (dueAt: Date) => {
  const wait = dueAt.getTime() - Date.now();
  if (wait < 30 * 60_000 || wait > 7 * DAY_MS) throw new HttpError(400, "Choose a time between 30 minutes and 7 days from now.");
};

router.post("/check-ins", async (req: AuthedRequest, res) => {
  if (!checkInsEnabled()) throw new HttpError(503, "Check-ins are not set up on this site.");
  const data = parse(checkInSchema, req.body);
  checkDue(data.dueAt);
  const userId = req.userId!;
  if ((await prisma.checkIn.count({ where: { userId, createdAt: { gt: new Date(Date.now() - DAY_MS) } } })) >= MAX_CHECK_INS_PER_DAY) throw new HttpError(429, "You can set up five check-ins a day.");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const checkIn = await prisma.checkIn.create({ data: { ...data, userId, contactToken: crypto.randomBytes(24).toString("base64url") } });
  try {
    await askContact(checkIn, user.name);
  } catch (err) {
    console.error("[check-in] Could not ask the contact:", err);
    await prisma.checkIn.delete({ where: { id: checkIn.id } });
    throw new HttpError(502, "We could not email your contact, so this check-in was not set up.");
  }
  res.status(201).json(await safetyOf(userId));
});

/** "I am safe", "cancel", or a later time. */
router.post("/check-ins/:checkInId/:action(safe|cancel|extend)", async (req: AuthedRequest, res) => {
  const { action } = req.params;
  let data: { status?: string; dueAt?: Date };
  if (action === "extend") {
    const { dueAt } = parse(z.object({ dueAt: z.coerce.date() }).strict(), req.body);
    checkDue(dueAt);
    data = { dueAt };
  } else data = { status: action === "safe" ? "safe" : "cancelled" };
  const { count } = await prisma.checkIn.updateMany({ where: { id: req.params.checkInId, userId: req.userId!, status: { in: ["awaiting_contact", "active"] } }, data });
  if (!count) throw new HttpError(409, "This check-in has already ended.");
  res.json(await safetyOf(req.userId!));
});

export default router;
