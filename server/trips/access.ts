import type { NextFunction, Response } from "express";
import type { Trip, TripMember } from "@prisma/client";
import { prisma } from "../db.js";
import type { AuthedRequest } from "../middleware/auth.js";

export type Role = "owner" | "editor" | "viewer";
const RANK: Record<string, number> = { viewer: 1, editor: 2, owner: 3 };

export interface TripRequest extends AuthedRequest {
  trip?: Trip;
  member?: TripMember;
}

/** The owner's member row. Trips made before groups existed get one on first use. */
export async function ensureOwner(trip: Trip): Promise<TripMember> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: trip.userId } });
  return prisma.tripMember.upsert({
    where: { tripId_userId: { tripId: trip.id, userId: trip.userId } },
    create: { tripId: trip.id, userId: trip.userId, name: user.name, role: "owner" },
    update: {},
  });
}

/**
 * Lets a request through when the user has at least `role` on the trip in :id. People who are
 * not on the trip get 404, so the answer does not reveal that it exists.
 */
export function requireTrip(role: Role) {
  return async (req: TripRequest, res: Response, next: NextFunction) => {
    const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
    let member: TripMember | null = null;
    if (trip) {
      member =
        trip.userId === req.userId
          ? await ensureOwner(trip)
          : await prisma.tripMember.findFirst({ where: { tripId: trip.id, userId: req.userId, leftAt: null } });
    }
    if (!trip || !member) return res.status(404).json({ error: "Trip not found." });
    if ((RANK[member.role] ?? 0) < RANK[role]) {
      return res.status(403).json({ error: role === "owner" ? "Only the person who created this trip can do that." : "You can view this trip but not change it." });
    }
    req.trip = trip;
    req.member = member;
    next();
  };
}
