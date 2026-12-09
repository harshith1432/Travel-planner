import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "travel-saathi" } },
    });
  }
} catch (err) {
  console.error("Failed to initialize Gemini client:", err);
}

export { ai };
