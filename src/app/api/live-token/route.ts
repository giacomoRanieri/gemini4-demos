import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatGeminiError, getGenAI } from "@/lib/gemini";

const RequestSchema = z.object({
  mode: z.enum(["live", "translate"]).default("live"),
});

export async function POST(req: NextRequest) {
  try {
    RequestSchema.parse(await req.json().catch(() => ({})));
    const ai = getGenAI("v1beta");
    const expireTime = new Date(Date.now() + 25 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
      },
    });

    return NextResponse.json({
      tokenName: token.name,
      expireTime,
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
