import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { prisma } from "../db.js";
import { createSessionCookie, requireAuth, SESSION_COOKIE, type AuthedRequest } from "../middleware/auth.js";
import { mailEnabled } from "../mail.js";
import { API_RATE_LIMIT, CREDENTIAL_RATE_LIMIT, RESET_EMAIL_RATE_LIMIT } from "../middleware/rateLimit.js";
import { readResetToken, sendResetLink } from "../passwordReset.js";
import { HttpError, parse, z } from "../validate.js";

const router = Router();
router.use(rateLimit(API_RATE_LIMIT));
const credentialLimiter = rateLimit(CREDENTIAL_RATE_LIMIT);

export const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export const publicUser = (user: User) => ({ id: user.id, email: user.email, name: user.name, language: user.language });

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
// bcrypt ignores everything after 72 bytes.
const newPassword = z.string().min(8, "Use at least 8 characters.").refine((p) => Buffer.byteLength(p) <= 72, "Use at most 72 characters.");

router.post("/signup", credentialLimiter, async (req, res) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(1, "Enter your name.").max(80),
      email,
      password: newPassword,
      language: z.enum(["en", "hi"]).default("en"),
    }),
    req.body
  );
  if (await prisma.user.findUnique({ where: { email: body.email } })) throw new HttpError(409, "An account with this email already exists.");
  const { password, ...data } = body;
  const user = await prisma.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 10) } });
  res.cookie(SESSION_COOKIE, createSessionCookie(user), { ...COOKIE_OPTIONS, maxAge: SESSION_MS });
  res.json({ user: publicUser(user) });
});

router.post("/login", credentialLimiter, async (req, res) => {
  const body = parse(z.object({ email, password: z.string().min(1, "Enter your password.") }), req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) throw new HttpError(401, "Invalid email or password.");
  res.cookie(SESSION_COOKIE, createSessionCookie(user), { ...COOKIE_OPTIONS, maxAge: SESSION_MS });
  res.json({ user: publicUser(user) });
});

router.post("/forgot-password", rateLimit(RESET_EMAIL_RATE_LIMIT), async (req, res) => {
  const body = parse(z.object({ email }), req.body);
  if (!mailEnabled()) throw new HttpError(503, "This site cannot send emails yet, so passwords cannot be reset.");
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  // Not awaited, and the answer is always the same, so it does not show who has an account.
  if (user) sendResetLink(user).catch((err) => console.error("[auth] Password reset email failed:", err));
  res.json({ status: "success" });
});

router.post("/reset-password", credentialLimiter, async (req, res) => {
  const body = parse(z.object({ token: z.string(), password: newPassword }), req.body);
  const claims = readResetToken(body.token);
  const passwordHash = await bcrypt.hash(body.password, 10);
  // Matching the version in the same step means that a link used twice at once works only once.
  const { count } = claims
    ? await prisma.user.updateMany({ where: { id: claims.userId, sessionVersion: claims.sessionVersion }, data: { passwordHash, sessionVersion: { increment: 1 } } })
    : { count: 0 };
  if (!claims || !count) throw new HttpError(400, "This link is too old or was already used. Please ask for a new one.");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: claims.userId } });
  res.cookie(SESSION_COOKIE, createSessionCookie(user), { ...COOKIE_OPTIONS, maxAge: SESSION_MS });
  res.json({ user: publicUser(user) });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
  res.json({ status: "success" });
});

router.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) throw new HttpError(401, "Not authenticated.");
  res.json({ user: publicUser(user) });
});

export default router;
