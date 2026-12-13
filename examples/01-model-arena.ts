import "dotenv/config";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });

const MODELS = [
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-4-carbon",
  "gemini-3.5-flash-lite",
] as const;

const PROMPT =
  "In 3 bullet points, explain the subtle hazard of using Redis SET NX EX without fencing tokens for distributed payment locks.";

async function main() {
  const ai = new GoogleGenAI({});

  const results = await Promise.all(
    MODELS.map(async (model) => {
      const start = performance.now();
      try {
        const res = await ai.interactions.create({
          model,
          input: PROMPT,
        });
        return {
          model,
          latencyMs: Math.round(performance.now() - start),
          inputTokens: res.usage?.total_input_tokens ?? 0,
          outputTokens: res.usage?.total_output_tokens ?? 0,
          thoughtTokens: res.usage?.total_thought_tokens ?? 0,
          text: (res.output_text ?? "").slice(0, 220).replace(/\n/g, " "),
          error: null as string | null,
        };
      } catch (err) {
        return {
          model,
          latencyMs: Math.round(performance.now() - start),
          inputTokens: 0,
          outputTokens: 0,
          thoughtTokens: 0,
          text: "",
          error: err instanceof Error ? err.message : String(err),
        };
      }
    })
  );

  console.table(results);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
