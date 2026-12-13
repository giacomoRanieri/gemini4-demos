import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

const schema = {
  type: "object",
  properties: {
    tier_99_9_monthly_downtime_minutes: { type: "number" },
    tier_99_99_monthly_downtime_minutes: { type: "number" },
    burn_rate_pct_for_18m_outage: { type: "number" },
    notes: { type: "string" },
  },
  required: [
    "tier_99_9_monthly_downtime_minutes",
    "tier_99_99_monthly_downtime_minutes",
    "burn_rate_pct_for_18m_outage",
    "notes",
  ],
};

async function main() {
  const ai = new GoogleGenAI({});
  const res = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input:
      "Using Python code execution, compute the exact monthly allowed downtime (in minutes) for a 30-day month at 99.9% and 99.99% SLA, and what percentage of the 99.9% monthly error budget is burned by an 18-minute outage.",
    tools: [{ type: "google_search" }, { type: "code_execution" }],
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  console.log("Steps:", res.steps?.map((s) => s.type).join(" -> "));
  console.log("Structured JSON:\n", res.output_text);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
