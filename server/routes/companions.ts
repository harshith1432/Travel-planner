import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma, toJson, fromJson } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { ai } from "../ai.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

function defaultMatchPercentage(companionInterests: string[], userInterests: string[]): number {
  if (!userInterests.length) return 50;
  const shared = companionInterests.filter((i) => userInterests.includes(i));
  return Math.round((shared.length / Math.max(companionInterests.length, 1)) * 100);
}

router.get("/", async (req: AuthedRequest, res) => {
  const companions = await prisma.companion.findMany();
  const matches = await prisma.match.findMany({ where: { userId: req.userId } });
  const messages = await prisma.message.findMany({ where: { userId: req.userId }, orderBy: { timestamp: "asc" } });

  res.json({
    companions: companions.map((c) => ({
      id: c.id,
      name: c.name,
      age: c.age,
      gender: c.gender,
      avatar: c.avatar,
      languages: fromJson<string[]>(c.languagesJson, []),
      interests: fromJson<string[]>(c.interestsJson, []),
      travelStyle: c.travelStyle,
      verificationStatus: c.verificationStatus,
      rating: c.rating,
      trustScore: c.trustScore,
    })),
    matches: matches.map((m) => ({
      companionId: m.companionId,
      matchPercentage: m.matchPercentage,
      sharedInterests: fromJson<string[]>(m.sharedInterestsJson, []),
      status: m.status,
    })),
    messages: messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      recipientId: m.senderId === "user" ? m.companionId : "user",
      companionId: m.companionId,
      text: m.text,
      timestamp: m.timestamp,
    })),
  });
});

router.post("/:id/match", async (req: AuthedRequest, res) => {
  const { action } = req.body; // 'request' | 'accept' | 'reject'
  const companion = await prisma.companion.findUnique({ where: { id: req.params.id } });
  if (!companion) return res.status(404).json({ error: "Companion not found." });

  const interests = fromJson<string[]>(companion.interestsJson, []);
  const status = action === "request" ? "sent" : action === "accept" ? "accepted" : action === "reject" ? "rejected" : "none";

  await prisma.match.upsert({
    where: { userId_companionId: { userId: req.userId!, companionId: companion.id } },
    update: { status },
    create: {
      userId: req.userId!,
      companionId: companion.id,
      matchPercentage: defaultMatchPercentage(interests, []),
      sharedInterestsJson: toJson([]),
      status,
    },
  });

  if (action === "accept") {
    await prisma.message.create({
      data: {
        userId: req.userId!,
        companionId: companion.id,
        senderId: companion.id,
        text: `That's fantastic! I'm glad we matched. Let's align on timings for the trip!`,
      },
    });
  }

  res.json({ status: "success" });
});

router.post("/:id/chat", async (req: AuthedRequest, res) => {
  const { text } = req.body;
  const companion = await prisma.companion.findUnique({ where: { id: req.params.id } });
  if (!companion || !text) return res.status(400).json({ error: "Companion and message text are required." });

  const userMsg = await prisma.message.create({
    data: { userId: req.userId!, companionId: companion.id, senderId: "user", text },
  });

  res.json({ status: "success", message: { ...userMsg, recipientId: companion.id } });

  setTimeout(async () => {
    let replyText = "Awesome! Let me check that and get back to you in a few minutes. Looking forward to the trip!";
    if (ai) {
      try {
        const prompt = `You are a real travel companion named ${companion.name} responding to a chat message on Travel Saathi AI. The user just said: "${text}". Write a very short, ultra-friendly, casual reply (1-2 sentences) agreeing to meet or discussing the trip. Keep it human-like and quick.`;
        const response = await ai.models.generateContent({ model: "gemini-3.5-flash", contents: prompt });
        if (response.text) replyText = response.text.trim().replace(/^"|"$/g, "");
      } catch (err) {
        console.error("Failed to generate companion chat reply:", err);
      }
    }
    await prisma.message.create({
      data: { userId: req.userId!, companionId: companion.id, senderId: companion.id, text: replyText },
    });
  }, 1500);
});

export default router;
