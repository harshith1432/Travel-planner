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
      data: { userId, contactsJson: toJson(DEFAULT_CONTACTS), nearestSafeZone: "Nearest Metro Station (CCTV Guarded)" },
    });
  }
  return profile;
}

function serialize(profile: Awaited<ReturnType<typeof ensureProfile>>) {
  return {
    isSOSActive: profile.isSOSActive,
    sosTriggerTime: profile.sosTriggerTime,
    liveLocationShared: profile.liveLocationShared,
    nearestSafeZone: profile.nearestSafeZone,
    contacts: fromJson(profile.contactsJson, []),
  };
}

router.get("/", async (req: AuthedRequest, res) => {
  const profile = await ensureProfile(req.userId!);
  res.json({ safety: serialize(profile) });
});

router.post("/sos", async (req: AuthedRequest, res) => {
  const { active, shareLocation } = req.body;
  await ensureProfile(req.userId!);

  const data: Record<string, unknown> = {};
  if (active !== undefined) {
    data.isSOSActive = active;
    data.sosTriggerTime = active ? new Date() : null;
  }
  if (shareLocation !== undefined) {
    data.liveLocationShared = shareLocation;
  }

  const updated = await prisma.safetyProfile.update({ where: { userId: req.userId! }, data });
  res.json({ status: "success", safety: serialize(updated) });
});

export default router;
