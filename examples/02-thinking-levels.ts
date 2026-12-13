import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

const LEVELS = ["low", "medium", "high", "xhigh"] as const;

async function main() {
  const ai = new GoogleGenAI({});
  const prompt =
    "Find all pairs of positive integers (a, b) such that a^2 + b^2 = 2025 and a <= b. Show exact reasoning.";

  for (const level of LEVELS) {
    const start = performance.now();
    const res = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: prompt,
      generation_config: {
        thinking_level: level,
      },
    });
    const ms = Math.round(performance.now() - start);
    console.log(`\n=== thinking_level=${level} (${ms} ms) ===`);
    console.log(
      `tokens: in=${res.usage?.total_input_tokens} out=${res.usage?.total_output_tokens} thought=${res.usage?.total_thought_tokens}`
    );
    console.log(res.output_text);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
