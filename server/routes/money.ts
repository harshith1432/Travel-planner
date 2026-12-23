import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { API_RATE_LIMIT } from "../middleware/rateLimit.js";
import { requireTrip, type TripRequest } from "../trips/access.js";
import { balancesOf, splitEqually, suggestPayments } from "../trips/money.js";
import { HttpError, parse, z } from "../validate.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
router.use(requireAuth);

async function moneyOf(tripId: string) {
  const [members, expenses, settlements] = await Promise.all([
    prisma.tripMember.findMany({ where: { tripId }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, leftAt: true } }),
    prisma.expense.findMany({ where: { tripId }, orderBy: { timestamp: "desc" }, include: { shares: { select: { memberId: true, amountPaise: true } } }, omit: { userId: true, tripId: true } }),
    prisma.settlement.findMany({ where: { tripId }, orderBy: { paidAt: "desc" }, omit: { tripId: true } }),
  ]);
  const balances = balancesOf(members.map((m) => m.id), expenses, settlements);
  return {
    members: members.map((m) => ({ id: m.id, name: m.name, active: !m.leftAt, balancePaise: balances.get(m.id)! })),
    expenses,
    settlements,
    suggestedPayments: suggestPayments(balances),
  };
}

const expenseSchema = z
  .object({
    /** Made by the browser, so an expense sent again after a lost connection is stored once. */
    id: z.uuid(),
    title: z.string().trim().min(1, "Say what it was for.").max(120),
    amount: z.number().positive("Enter an amount above zero.").max(10_000_000),
    category: z.enum(["Food", "Transport", "Stay", "Tickets", "Shopping", "Health", "Other"]),
    paymentMethod: z.enum(["Cash", "UPI", "Card", "Other"]).default("Cash"),
    paidById: z.string(),
    note: z.string().trim().max(300).nullish(),
    timestamp: z.coerce.date().optional(),
    /** Everyone listed shares equally, unless every entry has its own amount. */
    split: z.array(z.object({ memberId: z.string(), amountPaise: z.number().int().min(0).optional() })).min(1, "Choose who shares this cost.").max(50),
  })
  .strict();

async function readExpense(tripId: string, body: unknown, alreadyIn: string[] = []) {
  const { split, id, ...fields } = parse(expenseSchema, body);
  const ids = split.map((s) => s.memberId);
  if (new Set(ids).size !== ids.length) throw new HttpError(400, "Someone is listed twice in the split.");
  const members = await prisma.tripMember.findMany({ where: { tripId, OR: [{ leftAt: null }, { id: { in: alreadyIn } }] }, select: { id: true } });
  const allowed = new Set(members.map((m) => m.id));
  if (![...ids, fields.paidById].every((memberId) => allowed.has(memberId))) throw new HttpError(400, "Only people on this trip can share its costs.");

  const total = Math.round(fields.amount * 100);
  const custom = split.filter((s) => s.amountPaise !== undefined);
  let shares;
  if (!custom.length) shares = splitEqually(total, ids);
  else {
    if (custom.length !== split.length || custom.reduce((sum, s) => sum + s.amountPaise!, 0) !== total) throw new HttpError(400, "The shares must add up to the full amount.");
    shares = split.map((s) => ({ memberId: s.memberId, amountPaise: s.amountPaise! }));
  }
  return { id, fields: { ...fields, amount: total / 100 }, shares };
}

router.get("/:id/money", requireTrip("viewer"), async (req: TripRequest, res) => {
  res.json(await moneyOf(req.trip!.id));
});

router.post("/:id/expenses", requireTrip("editor"), async (req: TripRequest, res) => {
  const tripId = req.trip!.id;
  const { id, fields, shares } = await readExpense(tripId, req.body);
  const existing = await prisma.expense.findUnique({ where: { id } });
  if (existing && existing.tripId !== tripId) throw new HttpError(409, "This expense could not be saved. Please enter it again.");
  if (!existing) {
    try {
      await prisma.expense.create({ data: { ...fields, id, tripId, userId: req.userId!, shares: { create: shares } } });
    } catch (err) {
      // The same expense arrived twice at once; the other copy was stored.
      if ((err as { code?: string }).code !== "P2002") throw err;
    }
  }
  res.status(existing ? 200 : 201).json(await moneyOf(tripId));
});

async function ownExpense(req: TripRequest) {
  const expense = await prisma.expense.findFirst({ where: { id: req.params.expenseId, tripId: req.trip!.id }, include: { shares: true } });
  if (!expense) throw new HttpError(404, "That expense no longer exists.");
  return expense;
}

router.put("/:id/expenses/:expenseId", requireTrip("editor"), async (req: TripRequest, res) => {
  const expense = await ownExpense(req);
  const already = [...expense.shares.map((s) => s.memberId), ...(expense.paidById ? [expense.paidById] : [])];
  const { fields, shares } = await readExpense(req.trip!.id, req.body, already);
  await prisma.expense.update({ where: { id: expense.id }, data: { ...fields, shares: { deleteMany: {}, create: shares } } });
  res.json(await moneyOf(req.trip!.id));
});

router.delete("/:id/expenses/:expenseId", requireTrip("editor"), async (req: TripRequest, res) => {
  const expense = await ownExpense(req);
  await prisma.expense.delete({ where: { id: expense.id } });
  res.json(await moneyOf(req.trip!.id));
});

router.post("/:id/settlements", requireTrip("editor"), async (req: TripRequest, res) => {
  const tripId = req.trip!.id;
  const data = parse(z.object({ fromId: z.string(), toId: z.string(), amountPaise: z.number().int().positive().max(1_000_000_000) }).strict(), req.body);
  if (data.fromId === data.toId) throw new HttpError(400, "Choose two different people.");
  if ((await prisma.tripMember.count({ where: { tripId, id: { in: [data.fromId, data.toId] } } })) !== 2) throw new HttpError(400, "Only people on this trip can settle its costs.");
  await prisma.settlement.create({ data: { ...data, tripId } });
  res.status(201).json(await moneyOf(tripId));
});

router.delete("/:id/settlements/:settlementId", requireTrip("editor"), async (req: TripRequest, res) => {
  const { count } = await prisma.settlement.deleteMany({ where: { id: req.params.settlementId, tripId: req.trip!.id } });
  if (!count) throw new HttpError(404, "That payment no longer exists.");
  res.json(await moneyOf(req.trip!.id));
});

export default router;
