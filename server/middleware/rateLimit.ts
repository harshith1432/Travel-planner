import type { Request } from "express";
import { ipKeyGenerator, type Options } from "express-rate-limit";

const WINDOW_MS = 15 * 60 * 1000;

/**
 * Number of reverse proxies whose X-Forwarded-For entries can be trusted.
 * Render puts three in front of a web service. Set too low, visitors share a
 * limit; set too high, a caller can spoof their IP and dodge it.
 */
export const TRUST_PROXY_HOPS = Number(process.env.TRUST_PROXY_HOPS ?? (process.env.RENDER ? 3 : 0));

/**
 * General per-IP limit. Each router creates its own limiter from this, because
 * several routers share the "/api" prefix and one request can pass through more
 * than one of them.
 */
export const API_RATE_LIMIT: Partial<Options> = {
  windowMs: WINDOW_MS,
  limit: 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again in a few minutes." },
};

/**
 * Limit on failed login and signup attempts. Keyed by IP and email together so
 * people behind the same proxy or network cannot lock each other out.
 */
export const CREDENTIAL_RATE_LIMIT: Partial<Options> = {
  ...API_RATE_LIMIT,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    return `${ipKeyGenerator(req.ip ?? "")}|${email}`;
  },
  message: { error: "Too many attempts. Please try again in 15 minutes." },
};

/**
 * Limit on password reset emails to one address, whoever asks for them, so that nobody
 * can fill someone else's inbox.
 */
export const RESET_EMAIL_RATE_LIMIT: Partial<Options> = {
  ...API_RATE_LIMIT,
  limit: 5,
  keyGenerator: (req: Request) => String(req.body?.email ?? "").trim().toLowerCase(),
  message: { error: "Too many attempts. Please try again in 15 minutes." },
};

/** Limit on requests that can call Gemini or look up a new destination. */
export const AI_RATE_LIMIT: Partial<Options> = {
  ...API_RATE_LIMIT,
  limit: 60,
};
