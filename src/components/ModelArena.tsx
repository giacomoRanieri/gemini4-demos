"use client";

import { useState } from "react";
import { Clock, Coins, Cpu, Play, Sparkles, ChevronDown, ChevronRight, Info } from "lucide-react";
import { GEMINI_MODELS, type GeminiModelInfo } from "@/lib/models";
import { ARENA_PRESETS } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";
import { MarkdownView } from "@/components/MarkdownView";

interface ArenaResult {
  model: GeminiModelInfo["id"];
  thinkingLevel: string;
  latencyMs: number;
  outputText: string;
  thoughtSummary: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    thoughtTokens: number;
    totalTokens: number;
  };
  estimatedCostUsd: number;
  error: string | null;
}

const MODEL_IT_SUMMARIES: Record<GeminiModelInfo["id"], string> = {
  "gemini-4-carbon":
    "Il modello di ragionamento più potente per coding agentico prolungato, architettura complessa, dimostrazioni scientifiche e audit di sicurezza.",
  "gemini-4-neon":
    "Intelligenza di frontiera con completamento end-to-end più rapido su task complessi multi-step di ingegneria e analisi.",
  "gemini-4-hydrogen":
    "Veloce ed economico: il tuttofare Gemini 4 per coding quotidiano, sintesi ad alto volume e automazione agentica (Free tier disponibile).",
  "gemini-3.5-flash-lite":
    "Baseline veloce di generazione precedente usata per confrontare profondità di ragionamento, affidabilità dei tool e precisione strutturata di Gemini 4.",
};

export function ModelArena() {
  const { t } = useLocale();
  const [selectedPreset, setSelectedPreset] = useState(ARENA_PRESETS[0].id);
  const [prompt, setPrompt] = useState(ARENA_PRESETS[0].prompt);
  const [selectedModels, setSelectedModels] = useState<GeminiModelInfo["id"][]>([
    "gemini-4-hydrogen",
    "gemini-4-neon",
    "gemini-4-carbon",
    "gemini-3.5-flash-lite",
  ]);
  const [thinkingOverride, setThinkingOverride] = useState<"" | "low" | "medium" | "high">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ArenaResult[]>([]);
  const [openThoughts, setOpenThoughts] = useState<Record<string, boolean>>({});

  function toggleModel(id: GeminiModelInfo["id"]) {
    setSelectedModels((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((m) => m !== id)
          : prev
        : [...prev, id]
    );
  }

  function applyPreset(presetId: string) {
    setSelectedPreset(presetId);
    const found = ARENA_PRESETS.find((p) => p.id === presetId);
    if (found) setPrompt(found.prompt);
  }

  async function runArena() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/arena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          models: selectedModels,
          thinkingLevel: thinkingOverride || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t("Arena request failed", "Richiesta Arena fallita"));
      }
      setResults(data.results || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const maxLatency = Math.max(1, ...results.map((r) => r.latencyMs));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {t(
                "Gemini 4 Model Arena vs Previous Generation",
                "Arena Modelli Gemini 4 vs Generazione Precedente"
              )}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Run the exact same prompt in parallel across ",
                "Esegui lo stesso prompt in parallelo su "
              )}
              <span className="text-amber-300">Carbon</span>,{" "}
              <span className="text-cyan-300">Neon</span>,{" "}
              <span className="text-emerald-300">Hydrogen</span>{" "}
              {t("and ", "e ")}
              <span className="text-slate-300">Gemini 3.5 Flash-Lite</span>.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-300">
            <Info className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              {t("Note: ", "Nota: ")}
              <code>gemini-4-argon</code>{" "}
              {t(
                "is deprecated (auto-routes to Carbon); ",
                "è deprecato (instradato automaticamente su Carbon); i modelli "
              )}
              <code>2.5-*</code> {t("models are legacy.", "sono legacy.")}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GEMINI_MODELS.map((m) => {
            const active = selectedModels.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleModel(m.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-cyan-500/60 bg-slate-800/80 shadow-sm"
                    : "border-slate-800 bg-slate-950/40 opacity-60 hover:opacity-90"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">{m.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      m.freeTier
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {m.freeTier ? "Free + Paid" : "Paid Tier"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-mono text-slate-400">{m.id}</p>
                <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">
                  {t(m.summary, MODEL_IT_SUMMARIES[m.id])}
                </p>
                <p className="mt-2 text-[11px] text-slate-300">
                  ${m.inputPricePer1M.toFixed(2)} in / ${m.outputPricePer1M.toFixed(2)} out / 1M
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">
            {t("Presets:", "Esempi pronti:")}
          </span>
          {ARENA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                selectedPreset === p.id
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={6}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          placeholder={t(
            "Enter a reasoning, architecture, or coding prompt...",
            "Inserisci un prompt di ragionamento, architettura o coding..."
          )}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <label htmlFor="thinking-override">
              {t("Thinking level:", "Livello di thinking:")}
            </label>
            <select
              id="thinking-override"
              value={thinkingOverride}
              onChange={(e) =>
                setThinkingOverride(e.target.value as "" | "low" | "medium" | "high")
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="">
                {t(
                  "Model default (Carbon: medium, Neon/H2: high, 3.5: minimal)",
                  "Default del modello (Carbon: medium, Neon/H2: high, 3.5: minimal)"
                )}
              </option>
              <option value="low">{t("Force low", "Forza low")}</option>
              <option value="medium">{t("Force medium", "Forza medium")}</option>
              <option value="high">{t("Force high", "Forza high")}</option>
            </select>
          </div>

          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={runArena}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Running in parallel...", "Esecuzione in parallelo...")
              : t(
                  `Run ${selectedModels.length} Models`,
                  `Esegui ${selectedModels.length} Modelli`
                )}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {results.map((r) => {
            const info = GEMINI_MODELS.find((m) => m.id === r.model);
            const showThought = Boolean(openThoughts[r.model]);
            return (
              <div
                key={r.model}
                className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {info?.name ?? r.model}
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">
                      {r.model} · thinking={r.thinkingLevel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-cyan-400" />
                      {(r.latencyMs / 1000).toFixed(2)}s
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="h-3.5 w-3.5 text-violet-400" />
                      {r.usage.outputTokens}+{r.usage.thoughtTokens}t
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5 text-emerald-400" />
                      ${r.estimatedCostUsd.toFixed(5)}
                    </span>
                  </div>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all"
                    style={{ width: `${Math.max(4, (r.latencyMs / maxLatency) * 100)}%` }}
                  />
                </div>

                {r.error ? (
                  <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    {r.error}
                  </div>
                ) : (
                  <>
                    {r.thoughtSummary && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenThoughts((prev) => ({
                              ...prev,
                              [r.model]: !prev[r.model],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200"
                        >
                          {showThought ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                          <Sparkles className="h-3 w-3" />
                          {t(
                            `Thought Summary (${r.usage.thoughtTokens} thinking tokens)`,
                            `Riepilogo Ragionamento (${r.usage.thoughtTokens} thinking token)`
                          )}
                        </button>
                        {showThought && (
                          <div className="mt-2 max-h-56 overflow-auto">
                            <MarkdownView
                              content={r.thoughtSummary}
                              className="border-amber-500/25 text-amber-100/90"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-3 max-h-[28rem] overflow-auto">
                      <MarkdownView content={r.outputText} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
