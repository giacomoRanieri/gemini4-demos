import { GoogleGenAI } from "@google/genai";

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "GEMINI_API_KEY is not configured. Run `npm run setup:key` or add GEMINI_API_KEY to .env.local."
    );
    this.name = "MissingApiKeyError";
  }
}

export function isApiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

export function getGenAI(apiVersion: "v1" | "v1beta" = "v1"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion },
  });
}

export function formatGeminiError(error: unknown): string {
  if (error instanceof MissingApiKeyError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
