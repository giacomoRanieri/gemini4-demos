import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";
import { estimateCostUsd } from "@/lib/models";

const AttachmentSchema = z.object({
  name: z.string(),
  mimeType: z.string(),
  base64Data: z.string(),
});

const RequestSchema = z.object({
  model: z.enum(["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-carbon"]),
  prompt: z.string().min(1),
  contextText: z.string().default(""),
  maxOutputTokens: z.number().int().min(512).max(65536).default(8192),
  attachments: z.array(AttachmentSchema).max(5).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ai = getGenAI("v1");
    const startedAt = performance.now();

    type InputBlock =
      | { type: "text"; text: string }
      | { type: "image"; data: string; mime_type: string }
      | { type: "document"; data: string; mime_type: string };

    const inputBlocks: InputBlock[] = [];

    if (body.contextText.trim().length > 0) {
      inputBlocks.push({
        type: "text",
        text: `Context Bundle:\n${body.contextText}`,
      });
    }

    for (const att of body.attachments) {
      if (att.mimeType.startsWith("image/")) {
        inputBlocks.push({
          type: "image",
          data: att.base64Data,
          mime_type: att.mimeType,
        });
      } else if (att.mimeType === "application/pdf") {
        inputBlocks.push({
          type: "document",
          data: att.base64Data,
          mime_type: "application/pdf",
        });
      } else {
        const decoded = Buffer.from(att.base64Data, "base64").toString("utf8");
        inputBlocks.push({
          type: "text",
          text: `=== FILE: ${att.name} ===\n${decoded}`,
        });
      }
    }

    inputBlocks.push({
      type: "text",
      text: body.prompt,
    });

    const interaction = await ai.interactions.create({
      model: body.model,
      input: inputBlocks,
      generation_config: {
        max_output_tokens: body.maxOutputTokens,
        thinking_level: body.model === "gemini-4-carbon" ? "medium" : "high",
      },
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const usage = interaction.usage;
    const inputTokens = usage?.total_input_tokens ?? 0;
    const outputTokens = usage?.total_output_tokens ?? 0;
    const thoughtTokens = usage?.total_thought_tokens ?? 0;

    return NextResponse.json({
      model: body.model,
      status: interaction.status,
      latencyMs,
      outputText: interaction.output_text ?? "",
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
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
