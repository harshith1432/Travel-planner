import dotenv from "dotenv";

// Imported first, so every other module sees the values from .env.
dotenv.config({ quiet: true });

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not set. Copy .env.example to .env and set it to a long random value, for example the output of: openssl rand -hex 32");
}

export const JWT_SECRET: string = process.env.JWT_SECRET;

/** Public address of the site, used in links that are emailed. */
export const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/+$/, "");
