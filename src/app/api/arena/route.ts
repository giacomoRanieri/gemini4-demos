import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";
import {
  estimateCostUsd,
  GEMINI_MODELS,
  type GeminiModelInfo,
  MODEL_MAP,
} from "@/lib/models";

const RequestSchema = z.object({
  prompt: z.string().min(1).max(200000),
  models: z
    .array(
      z.enum([
        "gemini-4-carbon",
        "gemini-4-neon",
        "gemini-4-hydrogen",
        "gemini-3.5-flash-lite",
      ])
    )
    .min(1)
    .max(4),
  thinkingLevel: z.enum(["low", "medium", "high"]).optional(),
});

function extractThoughtSummary(steps: Array<{ type?: string; summary?: Array<{ type?: string; text?: string }> }> | undefined): string {
  if (!steps) return "";
  const chunks: string[] = [];
  for (const step of steps) {
    if (step.type === "thought" && Array.isArray(step.summary)) {
      for (const item of step.summary) {
        if (item.type === "text" && item.text) {
          chunks.push(item.text);
        }
      }
    }
  }
  return chunks.join("\n\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ai = getGenAI("v1");

    const results = await Promise.all(
      body.models.map(async (modelId: GeminiModelInfo["id"]) => {
        const startedAt = performance.now();
        const info = MODEL_MAP[modelId];
        const thinkingLevel =
          body.thinkingLevel && info.supportedThinkingLevels.includes(body.thinkingLevel)
            ? body.thinkingLevel
            : info.defaultThinking;

        try {
          const interaction = await ai.interactions.create({
            model: modelId,
            input: body.prompt,
            generation_config: {
              thinking_level: thinkingLevel,
              thinking_summaries: "auto",
            },
          });

          const latencyMs = Math.round(performance.now() - startedAt);
          const usage = interaction.usage;
          const inputTokens = usage?.total_input_tokens ?? 0;
          const outputTokens = usage?.total_output_tokens ?? 0;
          const thoughtTokens = usage?.total_thought_tokens ?? 0;

          return {
            model: modelId,
            thinkingLevel,
            latencyMs,
            outputText: interaction.output_text ?? "",
            thoughtSummary: extractThoughtSummary(
              interaction.steps as Array<{
                type?: string;
                summary?: Array<{ type?: string; text?: string }>;
              }>
            ),
            usage: {
              inputTokens,
              outputTokens,
              thoughtTokens,
              totalTokens: usage?.total_tokens ?? inputTokens + outputTokens + thoughtTokens,
            },
            estimatedCostUsd: estimateCostUsd(
              modelId,
              inputTokens,
              outputTokens,
              thoughtTokens
            ),
            error: null as string | null,
          };
        } catch (err) {
          return {
            model: modelId,
            thinkingLevel,
            latencyMs: Math.round(performance.now() - startedAt),
            outputText: "",
            thoughtSummary: "",
            usage: { inputTokens: 0, outputTokens: 0, thoughtTokens: 0, totalTokens: 0 },
            estimatedCostUsd: 0,
            error: formatGeminiError(err),
          };
        }
      })
    );

    const anyError = GEMINI_MODELS.length > 0 && results.every((r) => r.error);
    if (anyError && results[0]?.error?.includes("GEMINI_API_KEY")) {
      return NextResponse.json({ error: results[0].error }, { status: 400 });
    }

    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
