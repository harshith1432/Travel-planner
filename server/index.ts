/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import "./env.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import path from "path";
import fs from "fs";
import { createApp } from "./app.js";
import { API_RATE_LIMIT } from "./middleware/rateLimit.js";
import { startCheckInTimer } from "./trips/checkins.js";

// Express's error middleware handles anything inside a request. This covers rejections
// outside one, so a single failed background task does not stop the server.
process.on("unhandledRejection", (reason) => {
  console.error("[server] Unhandled rejection:", reason);
});

// process.cwd() (not import.meta.url): esbuild bundles this file to CJS for production,
// where import.meta is unavailable. Dev and production both start from the project root.
const projectRoot = process.cwd();
const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  const app = createApp();
  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({ root: projectRoot, server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(projectRoot, "dist");
    const indexHtml = path.join(distPath, "index.html");
    if (fs.existsSync(indexHtml)) {
      // Combined deploy: this server also serves the built SPA.
      app.use(express.static(distPath));
      app.get("*", rateLimit(API_RATE_LIMIT), (_req, res) => res.sendFile(indexHtml));
    } else {
      // API-only deploy (e.g. Render, with the frontend hosted separately on Vercel).
      app.get("*", (_req, res) => {
        res.status(404).json({ error: "Not found. This is an API-only deployment." });
      });
    }
  }
  startCheckInTimer();
  app.listen(PORT, "0.0.0.0", () => console.log(`[server] Listening on http://0.0.0.0:${PORT}`));
}

bootstrap().catch((err) => {
  console.error("[server] Could not start:", err);
  process.exit(1);
});
