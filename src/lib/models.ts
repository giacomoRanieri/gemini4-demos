export type ThinkingLevelOption = "minimal" | "low" | "medium" | "high" | "xhigh";

export interface GeminiModelInfo {
  id:
    | "gemini-4-carbon"
    | "gemini-4-neon"
    | "gemini-4-hydrogen"
    | "gemini-3.5-flash-lite";
  name: string;
  generation: "Gemini 4" | "Gemini 3.5 Baseline";
  tier: "Frontier Reasoning" | "Balanced Frontier" | "Fast Workhorse" | "Previous-Gen Baseline";
  freeTier: boolean;
  inputPricePer1M: number;
  outputPricePer1M: number;
  contextWindow: string;
  maxOutput: string;
  defaultThinking: ThinkingLevelOption;
  supportedThinkingLevels: ThinkingLevelOption[];
  summary: string;
  accentColor: string;
}

export const GEMINI_MODELS: GeminiModelInfo[] = [
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    generation: "Gemini 4",
    tier: "Frontier Reasoning",
    freeTier: false,
    inputPricePer1M: 4.0,
    outputPricePer1M: 20.0,
    contextWindow: "1,048,576",
    maxOutput: "65,536 (1M Long Decode)",
    defaultThinking: "medium",
    supportedThinkingLevels: ["low", "medium", "high"],
    summary:
      "Strongest reasoning model for sustained agentic coding, architecture, scientific proofs, and deep security audits.",
    accentColor: "#f59e0b",
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    generation: "Gemini 4",
    tier: "Balanced Frontier",
    freeTier: false,
    inputPricePer1M: 3.0,
    outputPricePer1M: 15.0,
    contextWindow: "1,048,576",
    maxOutput: "65,536 (1M Long Decode)",
    defaultThinking: "high",
    supportedThinkingLevels: ["low", "medium", "high", "xhigh"],
    summary:
      "Frontier-level intelligence with fast end-to-end task completion across complex multi-step engineering and analysis.",
    accentColor: "#22d3ee",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    generation: "Gemini 4",
    tier: "Fast Workhorse",
    freeTier: true,
    inputPricePer1M: 1.5,
    outputPricePer1M: 7.5,
    contextWindow: "1,048,576",
    maxOutput: "65,536 (1M Long Decode)",
    defaultThinking: "high",
    supportedThinkingLevels: ["low", "medium", "high", "xhigh"],
    summary:
      "Fast, cost-efficient Gemini 4 workhorse for everyday coding, high-volume synthesis, and agent automation (Free tier available).",
    accentColor: "#34d399",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    generation: "Gemini 3.5 Baseline",
    tier: "Previous-Gen Baseline",
    freeTier: true,
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.4,
    contextWindow: "1,048,576",
    maxOutput: "65,536",
    defaultThinking: "minimal",
    supportedThinkingLevels: ["minimal", "low", "medium", "high"],
    summary:
      "Previous-generation ultra-fast baseline used to contrast Gemini 4 reasoning depth, tool reliability, and structured accuracy.",
    accentColor: "#94a3b8",
  },
];

export const MODEL_MAP = Object.fromEntries(
  GEMINI_MODELS.map((m) => [m.id, m])
) as Record<GeminiModelInfo["id"], GeminiModelInfo>;

export function estimateCostUsd(
  modelId: GeminiModelInfo["id"],
  inputTokens: number,
  outputTokens: number,
  thoughtTokens = 0
): number {
  const info = MODEL_MAP[modelId];
  if (!info) return 0;
  // Output pricing includes thinking tokens on Gemini 4 models
  const billableOutput = outputTokens + thoughtTokens;
  return (
    (inputTokens / 1_000_000) * info.inputPricePer1M +
    (billableOutput / 1_000_000) * info.outputPricePer1M
  );
}

export const LIVE_VOICE_PRESETS = [
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Aoede",
  "Zephyr",
  "Orus",
  "Leda",
] as const;

export const LIVE_TRANSLATE_LANGUAGES = [
  { code: "it", label: "Italian (it)" },
  { code: "en", label: "English (en)" },
  { code: "es", label: "Spanish (es)" },
  { code: "fr", label: "French (fr)" },
  { code: "de", label: "German (de)" },
  { code: "ja", label: "Japanese (ja)" },
  { code: "pt", label: "Portuguese (pt)" },
  { code: "pl", label: "Polish (pl)" },
] as const;
