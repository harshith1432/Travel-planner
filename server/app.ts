import "./env.js";
import express, { Router } from "express";
import "express-async-errors"; // patches Express 4 to forward rejected async handlers to error middleware
import cookieParser from "cookie-parser";

import accountRoutes from "./routes/account.js";
import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/group.js";
import moneyRoutes from "./routes/money.js";
import planRoutes from "./routes/plan.js";
import publicRoutes from "./routes/public.js";
import safetyRoutes from "./routes/safety.js";
import tripRoutes from "./routes/trips.js";
import { TRUST_PROXY_HOPS } from "./middleware/rateLimit.js";
import { HttpError } from "./validate.js";

/** The API without a listening port, so tests can call it directly. */
export function createApp() {
  const app = express();
  app.set("trust proxy", TRUST_PROXY_HOPS);
  app.use(express.json());
  app.use(cookieParser());

  // Deployed split: the frontend (Vercel) proxies /api/* to this server, which keeps the
  // session cookie on one site. This CORS layer is only for direct cross-origin calls.
  const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim()).filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") return res.sendStatus(204);
    // The session cookie is SameSite=Lax. This also stops other sites' pages in browsers that say
    // where a request came from.
    const changesData = req.method !== "GET" && req.method !== "HEAD";
    if (changesData && req.headers["sec-fetch-site"] === "cross-site" && !(origin && allowedOrigins.includes(origin))) {
      return res.status(403).json({ error: "This request came from another website." });
    }
    next();
  });

  const api = Router();
  api.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  api.use("/auth", authRoutes);
  api.use("/account", accountRoutes);
  api.use("/trips", tripRoutes, planRoutes, groupRoutes, moneyRoutes);
  api.use("/safety", safetyRoutes);
  api.use("/public", publicRoutes);
  api.use((_req, res) => {
    res.status(404).json({ error: "Not found." });
  });
  app.use("/api", api);

  app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (res.headersSent) return;
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err.status === 400) return res.status(400).json({ error: "The request could not be read." });
    console.error("[server] Request error:", err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });
  return app;
}
