import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const ai = new GoogleGenAI({});
  const res = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input:
      "Design a complete TypeScript event-sourced order state machine (types, reducer, idempotent command handler, and 4 unit test cases) with strict invariants.",
    generation_config: {
      max_output_tokens: 4096,
      thinking_level: "high",
    },
  });

  console.log("Status:", res.status);
  console.log("Usage:", res.usage);
  console.log(res.output_text);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
