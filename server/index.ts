/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import tripRoutes from "./routes/trips.js";
import bookingsExpensesRoutes from "./routes/bookingsExpenses.js";
import tripActionRoutes from "./routes/tripActions.js";
import companionRoutes from "./routes/companions.js";
import safetyRoutes from "./routes/safety.js";

dotenv.config();

// process.cwd() (not import.meta.url) — esbuild bundles this file to CJS for
// production, where import.meta is unavailable; both `tsx` (dev) and `node
// dist/server.cjs` (prod) are run from the project root regardless.
const projectRoot = process.cwd();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(cookieParser());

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
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Travel Saathi AI] Server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
