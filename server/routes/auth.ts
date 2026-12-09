import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../db.js";
import { signSession, requireAuth, SESSION_COOKIE, type AuthedRequest } from "../middleware/auth.js";

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

function publicUser(user: { id: string; email: string; name: string; verificationStatus: string }) {
  return { id: user.id, email: user.email, name: user.name, verificationStatus: user.verificationStatus };
}

router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email: normalizedEmail, passwordHash },
  });
  await prisma.safetyProfile.create({
    data: {
      userId: user.id,
      contactsJson: JSON.stringify([
        { name: "National Emergency Help", type: "Emergency Contact", phone: "112", distance: "0.0 km", address: "National Unified Line" },
        { name: "Women Safety Helpline", type: "Women Safety Helpline", phone: "1091", distance: "0.0 km", address: "Statewide SOS Line" },
      ]),
    },
  });

  const token = signSession(user.id);
  res.cookie(SESSION_COOKIE, token, COOKIE_OPTIONS);
  res.json({ status: "success", user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const token = signSession(user.id);
  res.cookie(SESSION_COOKIE, token, COOKIE_OPTIONS);
  res.json({ status: "success", user: publicUser(user) });
});

router.post("/logout", (req, res) => {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.json({ status: "success" });
});

router.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) return res.status(401).json({ error: "Not authenticated." });
  res.json({ user: publicUser(user) });
});

export default router;
