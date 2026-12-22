import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev_insecure_fallback_secret";
export const SESSION_COOKIE = "ts_session";

const COOKIE_KEY = Buffer.from(crypto.hkdfSync("sha256", JWT_SECRET, "", "ts_session cookie encryption", 32));
const IV_BYTES = 12;
const TAG_BYTES = 16;

export interface AuthedRequest extends Request {
  userId?: string;
}

/** AES-256-GCM, encoded as base64url(iv | auth tag | ciphertext). */
function encryptToken(token: string): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", COOKIE_KEY, iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

/** Throws if the value was not produced by encryptToken with the current key. */
function decryptToken(value: string): string {
  const data = Buffer.from(value, "base64url");
  const iv = data.subarray(0, IV_BYTES);
  const tag = data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const decipher = crypto.createDecipheriv("aes-256-gcm", COOKIE_KEY, iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString("utf8");
}

/** Creates the encrypted session value to store in the session cookie. */
export function createSessionCookie(userId: string): string {
  return encryptToken(jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" }));
}

function readSession(cookie: string): string {
  const payload = jwt.verify(decryptToken(cookie), JWT_SECRET) as { userId: string };
  return payload.userId;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const cookie = req.cookies?.[SESSION_COOKIE];
  if (!cookie) {
    return res.status(401).json({ error: "Not authenticated." });
  }
  try {
    req.userId = readSession(cookie);
    next();
  } catch {
    return res.status(401).json({ error: "Session expired or invalid." });
  }
}

export function readOptionalAuth(req: AuthedRequest): string | null {
  const cookie = req.cookies?.[SESSION_COOKIE];
  if (!cookie) return null;
  try {
    return readSession(cookie);
  } catch {
    return null;
  }
}
