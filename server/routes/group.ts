import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import crypto from "crypto";
import { prisma, fromJson, toJson } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { requireTrip, type TripRequest } from "../trips/access.js";
import { costsOf, edit, loadTrip } from "../trips/service.js";
import { HttpError, parse, z } from "../validate.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

const prefsSchema = z
  .object({
    interests: z.array(z.string().trim().min(1).max(40)).max(12),
    pace: z.enum(["Relaxed", "Moderate", "Packed"]),
    /** The most this person wants to spend, in rupees. Never shown to anyone else. */
    maxBudget: z.number().min(0).max(10_000_000).nullable(),
    avoidStairs: z.boolean(),
    /** One place this person really wants to see. */
    mustSee: z.string().trim().max(80),
  })
  .strict();
type Prefs = z.infer<typeof prefsSchema>;

/** With fewer answers than this, a count would give away one person's limit. */
const MIN_BUDGET_ANSWERS = 3;

async function groupOf(req: TripRequest) {
  const tripId = req.trip!.id;
  const [members, links, polls, loaded] = await Promise.all([
    prisma.tripMember.findMany({ where: { tripId, leftAt: null }, orderBy: { createdAt: "asc" } }),
    prisma.shareLink.findMany({ where: { tripId, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
    prisma.poll.findMany({ where: { tripId }, orderBy: { createdAt: "desc" }, include: { votes: true } }),
    loadTrip(tripId),
  ]);
  const answers = members.flatMap((m) => fromJson<Prefs | null>(m.prefsJson, null) ?? []);
  const limits = answers.flatMap((a) => (a.maxBudget === null ? [] : [a.maxBudget]));
  const perPerson = costsOf(loaded);
  const counts = new Map<string, number>();
  for (const interest of answers.flatMap((a) => a.interests)) counts.set(interest, (counts.get(interest) ?? 0) + 1);
  const canManage = req.member!.role !== "viewer";
  return {
    you: req.member!.id,
    yourPrefs: fromJson<Prefs | null>(req.member!.prefsJson, null),
    members: members.map((m) => ({ id: m.id, name: m.name, role: m.role, isGuest: !m.userId, hasAnswered: m.prefsJson !== "null" })),
    summary: {
      answered: answers.length,
      interests: [...counts].map(([name, votes]) => ({ name, votes })).sort((a, b) => b.votes - a.votes),
      fitsBudget: limits.length >= MIN_BUDGET_ANSWERS ? { yes: limits.filter((limit) => limit >= perPerson.perPersonLow).length, of: limits.length } : null,
    },
    links: canManage ? links.filter((l) => l.kind === "view" || req.member!.role === "owner").map(({ id, token, kind, role, expiresAt }) => ({ id, token, kind, role, expiresAt })) : [],
    polls: polls.map((poll) => ({
      id: poll.id,
      question: poll.question,
      isClosed: poll.isClosed,
      yourVote: poll.votes.find((v) => v.memberId === req.member!.id)?.optionIndex ?? null,
      options: fromJson<string[]>(poll.optionsJson, []).map((text, i) => ({ text, votes: poll.votes.filter((v) => v.optionIndex === i).length })),
    })),
  };
}

router.get("/:id/group", requireTrip("viewer"), async (req: TripRequest, res) => {
  res.json(await groupOf(req));
});

// ---------------------------------------------------------------- people

/** Someone who shares the costs but has no account. */
router.post("/:id/members", requireTrip("editor"), async (req: TripRequest, res) => {
  const { name } = parse(z.object({ name: z.string().trim().min(1, "Enter a name.").max(80) }).strict(), req.body);
  if ((await prisma.tripMember.count({ where: { tripId: req.trip!.id, leftAt: null } })) >= 50) throw new HttpError(409, "A trip can have at most 50 people.");
  await prisma.tripMember.create({ data: { tripId: req.trip!.id, name, role: "viewer" } });
  res.status(201).json(await groupOf(req));
});

router.patch("/:id/members/:memberId", requireTrip("owner"), async (req: TripRequest, res) => {
  const { role } = parse(z.object({ role: z.enum(["editor", "viewer"]) }).strict(), req.body);
  const { count } = await prisma.tripMember.updateMany({ where: { id: req.params.memberId, tripId: req.trip!.id, role: { not: "owner" }, userId: { not: null } }, data: { role } });
  if (!count) throw new HttpError(404, "That person cannot be changed.");
  res.json(await groupOf(req));
});

/** The owner removes someone, or a member leaves. The row stays so old expenses still add up. */
router.delete("/:id/members/:memberId", requireTrip("viewer"), async (req: TripRequest, res) => {
  const member = await prisma.tripMember.findFirst({ where: { id: req.params.memberId, tripId: req.trip!.id, leftAt: null } });
  if (!member) throw new HttpError(404, "That person is not on this trip.");
  const isSelf = member.id === req.member!.id;
  if (!isSelf && req.member!.role !== "owner") throw new HttpError(403, "Only the person who created this trip can remove others.");
  if (member.role === "owner") throw new HttpError(409, "The person who created the trip cannot leave it. Delete the trip instead.");
  await prisma.tripMember.update({ where: { id: member.id }, data: { leftAt: new Date(), prefsJson: "null" } });
  res.json(isSelf ? { left: true } : await groupOf(req));
});

// ---------------------------------------------------------------- links

router.post("/:id/links", requireTrip("editor"), async (req: TripRequest, res) => {
  const body = parse(z.object({ kind: z.enum(["view", "invite"]), role: z.enum(["editor", "viewer"]).default("viewer"), days: z.number().int().min(1).max(90).default(14) }).strict(), req.body);
  if (body.kind === "invite" && req.member!.role !== "owner") throw new HttpError(403, "Only the person who created this trip can invite others.");
  await prisma.shareLink.create({
    data: { tripId: req.trip!.id, kind: body.kind, role: body.role, token: crypto.randomBytes(24).toString("base64url"), expiresAt: new Date(Date.now() + body.days * 86_400_000) },
  });
  res.status(201).json(await groupOf(req));
});

router.delete("/:id/links/:linkId", requireTrip("editor"), async (req: TripRequest, res) => {
  const ownerOnly = req.member!.role === "owner" ? {} : { kind: "view" };
  const { count } = await prisma.shareLink.updateMany({ where: { id: req.params.linkId, tripId: req.trip!.id, ...ownerOnly }, data: { revokedAt: new Date() } });
  if (!count) throw new HttpError(404, "That link no longer exists.");
  res.json(await groupOf(req));
});

// ---------------------------------------------------------------- private answers

router.put("/:id/preferences", requireTrip("viewer"), async (req: TripRequest, res) => {
  const prefs = parse(prefsSchema, req.body);
  req.member = await prisma.tripMember.update({ where: { id: req.member!.id }, data: { prefsJson: toJson(prefs) } });
  res.json(await groupOf(req));
});

/** Puts everyone's wishes into the trip settings: all interests, the slowest pace and the strictest need. */
router.post("/:id/preferences/apply", requireTrip("editor"), async (req: TripRequest, res) => {
  const { summary } = await groupOf(req);
  if (!summary.answered) throw new HttpError(409, "Nobody has answered yet.");
  const members = await prisma.tripMember.findMany({ where: { tripId: req.trip!.id, leftAt: null } });
  const answers = members.flatMap((m) => fromJson<Prefs | null>(m.prefsJson, null) ?? []);
  const pace = (["Relaxed", "Moderate", "Packed"] as const).find((p) => answers.some((a) => a.pace === p))!;
  await edit(req.trip!.id, "Group wishes used", (db, { inputs }) =>
    db.trip.update({
      where: { id: req.trip!.id },
      data: {
        pace,
        interestsJson: toJson(summary.interests.map((i) => i.name)),
        niceToSeeJson: toJson([...new Set([...inputs.niceToSee, ...answers.map((a) => a.mustSee).filter(Boolean)])].slice(0, 20)),
        comfortJson: toJson({ ...inputs.comfort, avoidStairs: inputs.comfort.avoidStairs || answers.some((a) => a.avoidStairs) }),
      },
    })
  );
  res.json({ status: "success" });
});

// ---------------------------------------------------------------- polls

const pollSchema = z
  .object({ question: z.string().trim().min(1, "Write a question.").max(200), options: z.array(z.string().trim().min(1).max(100)).min(2, "Give at least two options.").max(8) })
  .strict()
  .refine((p) => new Set(p.options).size === p.options.length, "Two options are the same.");

router.post("/:id/polls", requireTrip("editor"), async (req: TripRequest, res) => {
  const { question, options } = parse(pollSchema, req.body);
  await prisma.poll.create({ data: { tripId: req.trip!.id, question, optionsJson: toJson(options) } });
  res.status(201).json(await groupOf(req));
});

async function openPoll(req: TripRequest) {
  const poll = await prisma.poll.findFirst({ where: { id: req.params.pollId, tripId: req.trip!.id } });
  if (!poll) throw new HttpError(404, "That poll no longer exists.");
  return poll;
}

router.put("/:id/polls/:pollId/vote", requireTrip("viewer"), async (req: TripRequest, res) => {
  const { option } = parse(z.object({ option: z.number().int().min(0) }).strict(), req.body);
  const poll = await openPoll(req);
  if (poll.isClosed) throw new HttpError(409, "This poll is closed.");
  if (option >= fromJson<string[]>(poll.optionsJson, []).length) throw new HttpError(400, "Choose one of the options.");
  const memberId = req.member!.id;
  await prisma.vote.upsert({ where: { pollId_memberId: { pollId: poll.id, memberId } }, create: { pollId: poll.id, memberId, optionIndex: option }, update: { optionIndex: option } });
  res.json(await groupOf(req));
});

router.post("/:id/polls/:pollId/close", requireTrip("editor"), async (req: TripRequest, res) => {
  await prisma.poll.update({ where: { id: (await openPoll(req)).id }, data: { isClosed: true } });
  res.json(await groupOf(req));
});

router.delete("/:id/polls/:pollId", requireTrip("editor"), async (req: TripRequest, res) => {
  await prisma.poll.delete({ where: { id: (await openPoll(req)).id } });
  res.json(await groupOf(req));
});

export default router;
