import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";
import { estimateCostUsd, MODEL_MAP, type ThinkingLevelOption } from "@/lib/models";

const RequestSchema = z.object({
  model: z.enum(["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-carbon"]),
  prompt: z.string().min(1).max(40000),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ai = getGenAI("v1");
    const info = MODEL_MAP[body.model];
    const levels: ThinkingLevelOption[] = info.supportedThinkingLevels;

    const runs = await Promise.all(
      levels.map(async (level) => {
        const startedAt = performance.now();
        try {
          const interaction = await ai.interactions.create({
            model: body.model,
            input: body.prompt,
            generation_config: {
              thinking_level: level,
              thinking_summaries: "auto",
            },
          });
          const latencyMs = Math.round(performance.now() - startedAt);
          const usage = interaction.usage;
          const inputTokens = usage?.total_input_tokens ?? 0;
          const outputTokens = usage?.total_output_tokens ?? 0;
          const thoughtTokens = usage?.total_thought_tokens ?? 0;

          const thoughtChunks: string[] = [];
          for (const step of interaction.steps ?? []) {
            if (step.type === "thought" && step.summary) {
              for (const item of step.summary) {
                if (item.type === "text" && item.text) {
                  thoughtChunks.push(item.text);
                }
              }
            }
          }

          return {
            thinkingLevel: level,
            latencyMs,
            outputText: interaction.output_text ?? "",
            thoughtSummary: thoughtChunks.join("\n\n"),
            usage: {
              inputTokens,
              outputTokens,
              thoughtTokens,
              totalTokens: usage?.total_tokens ?? 0,
            },
            estimatedCostUsd: estimateCostUsd(
              body.model,
              inputTokens,
              outputTokens,
              thoughtTokens
            ),
            error: null as string | null,
          };
        } catch (err) {
          return {
            thinkingLevel: level,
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

    return NextResponse.json({ model: body.model, runs });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
