/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import "express-async-errors"; // patches Express 4 to forward rejected async handlers to error middleware
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import tripRoutes from "./routes/trips.js";
import bookingsExpensesRoutes from "./routes/bookingsExpenses.js";
import tripActionRoutes from "./routes/tripActions.js";
import companionRoutes from "./routes/companions.js";
import safetyRoutes from "./routes/safety.js";
import { API_RATE_LIMIT, TRUST_PROXY_HOPS } from "./middleware/rateLimit.js";

dotenv.config();

// Last-resort safety nets — a single failed request (e.g. a DB error) must
// never take the whole process down. Express's own error middleware below
// handles anything inside the request/response cycle; this covers rejections
// outside it (e.g. the companion chat's detached setTimeout callback).
process.on("unhandledRejection", (reason) => {
  console.error("[Travel Saathi AI] Unhandled rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[Travel Saathi AI] Uncaught exception:", err);
});

// process.cwd() (not import.meta.url) — esbuild bundles this file to CJS for
// production, where import.meta is unavailable; both `tsx` (dev) and `node
// dist/server.cjs` (prod) are run from the project root regardless.
const projectRoot = process.cwd();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set("trust proxy", TRUST_PROXY_HOPS);

app.use(express.json());
app.use(cookieParser());

// Deployed split: frontend (Vercel) proxies /api/* to this server via a rewrite,
// which keeps auth cookies same-origin from the browser's perspective. This CORS
// layer is a fallback for direct cross-origin calls (local testing, previews).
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
  next();
});

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api", bookingsExpensesRoutes);
app.use("/api", tripActionRoutes);
app.use("/api/companions", companionRoutes);
app.use("/api/safety", safetyRoutes);

async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      root: projectRoot,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(projectRoot, "dist");
    const indexHtml = path.join(distPath, "index.html");
    if (fs.existsSync(indexHtml)) {
      // Combined deploy: this server also serves the built SPA.
      app.use(express.static(distPath));
      app.get("*", rateLimit(API_RATE_LIMIT), (req, res) => res.sendFile(indexHtml));
    } else {
      // API-only deploy (e.g. Render, with the frontend hosted separately on Vercel).
      app.get("*", (req, res) => res.status(404).json({ error: "Not found. This is an API-only deployment." }));
    }
  }

  // Must be registered last: catches errors thrown or rejected anywhere in the
  // request/response cycle (including async route handlers, via express-async-errors)
  // instead of letting them crash the whole process.
  app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("[Travel Saathi AI] Request error:", err);
    if (res.headersSent) return;
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Travel Saathi AI] Server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
