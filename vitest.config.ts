import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      JWT_SECRET: "only-for-tests",
      GEMINI_API_KEY: "",
      PUBLIC_URL: "https://trips.example",
      // The API tests empty this database. They are skipped when it is not set.
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
    },
  },
});
