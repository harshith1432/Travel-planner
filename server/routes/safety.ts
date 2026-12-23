import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma, toJson, fromJson } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

const DEFAULT_CONTACTS = [
  { name: "National Emergency Help", type: "Emergency Contact", phone: "112", distance: "0.0 km", address: "National Unified Line" },
  { name: "Women Safety Helpline", type: "Women Safety Helpline", phone: "1091", distance: "0.0 km", address: "Statewide SOS Line" },
];

async function ensureProfile(userId: string) {
  let profile = await prisma.safetyProfile.findUnique({ where: { userId } });
  if (!profile) {
    profile = await prisma.safetyProfile.create({
      data: { userId, contactsJson: toJson(DEFAULT_CONTACTS) },
    });
  }
  return profile;
}

router.get("/", async (req: AuthedRequest, res) => {
  const profile = await ensureProfile(req.userId!);
  res.json({ safety: { contacts: fromJson(profile.contactsJson, []) } });
});

export default router;
