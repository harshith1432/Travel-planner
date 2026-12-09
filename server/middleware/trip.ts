import type { Response, NextFunction } from "express";
import { prisma } from "../db.js";
import type { AuthedRequest } from "./auth.js";
import type { Trip } from "@prisma/client";

export interface TripScopedRequest extends AuthedRequest {
  trip?: Trip;
}

export async function requireTripOwnership(req: TripScopedRequest, res: Response, next: NextFunction) {
  const tripId = req.params.tripId || req.params.id;
  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip || trip.userId !== req.userId) {
    return res.status(404).json({ error: "Trip not found." });
  }
  req.trip = trip;
  next();
}
