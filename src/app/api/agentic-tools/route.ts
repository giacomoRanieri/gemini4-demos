import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";
import { estimateCostUsd } from "@/lib/models";

const RequestSchema = z.object({
  model: z.enum([
    "gemini-4-hydrogen",
    "gemini-4-neon",
    "gemini-4-carbon",
    "gemini-3.5-flash-lite",
  ]),
  compareBaseline: z.boolean().default(true),
  prompt: z.string().min(1).max(20000),
});

const REPORT_SCHEMA = {
  type: "object",
  properties: {
    executive_summary: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          notes: { type: "string" },
        },
        required: ["label", "value", "notes"],
      },
    },
    verification_formula: { type: "string" },
    sources_used: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["executive_summary", "findings", "verification_formula", "sources_used"],
};

async function runSingle(
  model: "gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon" | "gemini-3.5-flash-lite",
  prompt: string
) {
  const ai = getGenAI("v1");
  const startedAt = performance.now();
  try {
    const interaction = await ai.interactions.create({
      model,
      input: prompt,
      tools: [{ type: "google_search" }, { type: "code_execution" }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: REPORT_SCHEMA,
      },
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const usage = interaction.usage;
    const inputTokens = usage?.total_input_tokens ?? 0;
    const outputTokens = usage?.total_output_tokens ?? 0;
    const thoughtTokens = usage?.total_thought_tokens ?? 0;

    let parsedJson: unknown = null;
    try {
      parsedJson = JSON.parse(interaction.output_text ?? "null");
    } catch {
      parsedJson = null;
    }

    const timeline = (interaction.steps ?? []).map((step) => {
      if (step.type === "google_search_call") {
        return {
          type: "google_search_call",
          detail: JSON.stringify(step.arguments),
        };
      }
      if (step.type === "google_search_result") {
        return {
          type: "google_search_result",
          detail: `${step.result?.length ?? 0} grounded result(s)`,
        };
      }
      if (step.type === "code_execution_call") {
        return {
          type: "code_execution_call",
          detail: JSON.stringify(step.arguments),
        };
      }
      if (step.type === "code_execution_result") {
        return {
          type: "code_execution_result",
          detail:
            typeof step.result === "string"
              ? step.result
              : JSON.stringify(step.result),
        };
      }
      if (step.type === "thought") {
        const text = (step.summary ?? [])
          .filter((s): s is { type: "text"; text: string } => s.type === "text")
          .map((s) => s.text)
          .join(" ");
        return { type: "thought", detail: text.slice(0, 400) };
      }
      return { type: step.type, detail: "Model output generated" };
    });

    return {
      model,
      latencyMs,
      outputText: interaction.output_text ?? "",
      parsedJson,
      timeline,
      usage: {
        inputTokens,
        outputTokens,
        thoughtTokens,
        totalTokens: usage?.total_tokens ?? 0,
      },
      estimatedCostUsd: estimateCostUsd(model, inputTokens, outputTokens, thoughtTokens),
      error: null as string | null,
    };
  } catch (err) {
    return {
      model,
      latencyMs: Math.round(performance.now() - startedAt),
      outputText: "",
      parsedJson: null,
      timeline: [],
      usage: { inputTokens: 0, outputTokens: 0, thoughtTokens: 0, totalTokens: 0 },
      estimatedCostUsd: 0,
      error: formatGeminiError(err),
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const modelsToRun =
      body.compareBaseline && body.model !== "gemini-3.5-flash-lite"
        ? [body.model, "gemini-3.5-flash-lite" as const]
        : [body.model];

    const runs = await Promise.all(
      modelsToRun.map((m) => runSingle(m, body.prompt))
    );

    return NextResponse.json({ runs });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
