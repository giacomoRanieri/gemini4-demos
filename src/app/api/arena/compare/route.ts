import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";

const ResultEntrySchema = z.object({
  model: z.string(),
  thinkingLevel: z.string(),
  latencyMs: z.number(),
  estimatedCostUsd: z.number(),
  outputText: z.string(),
});

const RequestSchema = z.object({
  prompt: z.string().min(1).max(200000),
  locale: z.enum(["en", "it"]).default("en"),
  results: z.array(ResultEntrySchema).min(2).max(4),
});

const DIFF_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    key_differences: {
      type: "array",
      items: {
        type: "object",
        properties: {
          dimension: { type: "string" },
          strongest_model: { type: "string" },
          explanation: { type: "string" },
        },
        required: ["dimension", "strongest_model", "explanation"],
      },
    },
    model_verdicts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          model: { type: "string" },
          strengths: { type: "string" },
          missed_or_weaker: { type: "string" },
        },
        required: ["model", "strengths", "missed_or_weaker"],
      },
    },
    recommendation: { type: "string" },
  },
  required: ["summary", "key_differences", "model_verdicts", "recommendation"],
};

export interface ArenaDiffAnalysis {
  summary: string;
  key_differences: Array<{
    dimension: string;
    strongest_model: string;
    explanation: string;
  }>;
  model_verdicts: Array<{
    model: string;
    strengths: string;
    missed_or_weaker: string;
  }>;
  recommendation: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const validResults = body.results.filter((r) => r.outputText.trim().length > 0);
    if (validResults.length < 2) {
      return NextResponse.json(
        { error: "At least 2 successful model outputs are needed to compare differences." },
        { status: 400 }
      );
    }

    const ai = getGenAI("v1");
    const startedAt = performance.now();

    const languageInstruction =
      body.locale === "it"
        ? "Write ALL fields of the JSON response in natural, precise Italian (keep model IDs and technical identifiers as-is)."
        : "Write ALL fields of the JSON response in clear, concise English.";

    const serializedOutputs = validResults
      .map(
        (r) =>
          `### MODEL: ${r.model} (thinking=${r.thinkingLevel}, latency=${r.latencyMs}ms, estCost=$${r.estimatedCostUsd.toFixed(
            5
          )})\n${r.outputText}`
      )
      .join("\n\n---\n\n");

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: `You are an objective technical evaluator comparing the FULL outputs produced by different Gemini models for the exact same user prompt.
${languageInstruction}

Read the complete ORIGINAL PROMPT and every complete model response carefully without skipping or truncating details. Be concrete and evidence-based: point out actual differences in correctness, edge cases caught or missed, depth of reasoning, structure/readability, and speed-vs-cost trade-off. Write complete, self-contained sentences for every model without cutting off or omitting important parts. Do not invent differences if two outputs agree closely; state clearly where they converge and where they diverge.

ORIGINAL PROMPT:
${body.prompt}

MODEL OUTPUTS TO COMPARE:
${serializedOutputs}`,
      generation_config: {
        thinking_level: "low",
        max_output_tokens: 8192,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: DIFF_SCHEMA,
      },
    });

    const analysis = JSON.parse(interaction.output_text ?? "{}") as ArenaDiffAnalysis;

    return NextResponse.json({
      latencyMs: Math.round(performance.now() - startedAt),
      analysis,
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
