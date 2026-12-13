"use client";

import { useEffect, useState } from "react";
import { Code2, Globe, Play, Braces } from "lucide-react";
import { AGENTIC_TOOLS_PRESETS, pickLocale } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";

interface AgenticRun {
  model: string;
  latencyMs: number;
  outputText: string;
  parsedJson: unknown;
  timeline: Array<{ type: string; detail: string }>;
  usage: {
    inputTokens: number;
    outputTokens: number;
    thoughtTokens: number;
    totalTokens: number;
  };
  estimatedCostUsd: number;
  error: string | null;
}

export function AgenticTools() {
  const { locale, t } = useLocale();
  const [model, setModel] = useState<"gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon">(
    "gemini-4-hydrogen"
  );
  const [compareBaseline, setCompareBaseline] = useState(true);
  const [selectedPreset, setSelectedPreset] = useState(AGENTIC_TOOLS_PRESETS[0].id);
  const [prompt, setPrompt] = useState(() => pickLocale(AGENTIC_TOOLS_PRESETS[0].prompt, locale));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<AgenticRun[]>([]);

  useEffect(() => {
    const active = AGENTIC_TOOLS_PRESETS.find((p) => p.id === selectedPreset);
    if (!active) return;
    setPrompt((current) => {
      const isPreset = AGENTIC_TOOLS_PRESETS.some(
        (p) => current === p.prompt.en || current === p.prompt.it
      );
      return isPreset ? pickLocale(active.prompt, locale) : current;
    });
  }, [locale, selectedPreset]);

  async function runTools() {
    setLoading(true);
    setError(null);
    setRuns([]);
    try {
      const res = await fetch("/api/agentic-tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, compareBaseline, prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Agentic tools request failed", "Richiesta Agentic Tools fallita"));
      setRuns(data.runs || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {t(
                "Agentic Tools + Structured Output Combo",
                "Combo Tool Agentici + Output Strutturato"
              )}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t("Combines ", "Combina ")}
              <strong>Google Search Grounding</strong>,{" "}
              <strong>{t("Sandbox Python Code Execution", "Esecuzione Codice Python Sandbox")}</strong>
              {t(" and strict ", " e rigorosi ")}
              <strong>JSON Schema Structured Outputs</strong>{" "}
              {t("in a single interaction turn.", "in un singolo turno di interazione.")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={model}
              onChange={(e) =>
                setModel(
                  e.target.value as "gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon"
                )
              }
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
              <option value="gemini-4-neon">gemini-4-neon</option>
              <option value="gemini-4-carbon">gemini-4-carbon</option>
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={compareBaseline}
                onChange={(e) => setCompareBaseline(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950"
              />
              {t("Compare vs gemini-3.5-flash-lite", "Confronta con gemini-3.5-flash-lite")}
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {AGENTIC_TOOLS_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPreset(p.id);
                setPrompt(pickLocale(p.prompt, locale));
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                selectedPreset === p.id
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-cyan-500/60"
              }`}
            >
              {pickLocale(p.title, locale)}
            </button>
          ))}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={runTools}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Executing Search + Python + Schema...", "Esecuzione Search + Python + Schema...")
              : t("Run Tool Pipeline", "Avvia Pipeline Tool")}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {runs.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {runs.map((r) => (
            <div
              key={r.model}
              className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-mono text-sm font-semibold text-white">{r.model}</span>
                <span className="text-xs text-slate-400">
                  {(r.latencyMs / 1000).toFixed(2)}s · ${r.estimatedCostUsd.toFixed(5)}
                </span>
              </div>

              {r.error ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {r.error}
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-300">
                      {t("Execution Steps Timeline", "Timeline Step di Esecuzione")} (
                      {r.timeline.length})
                    </div>
                    <div className="max-h-48 space-y-1.5 overflow-auto pr-1">
                      {r.timeline.map((step, i) => (
                        <div
                          key={`${step.type}-${i}`}
                          className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-[11px]"
                        >
                          {step.type.includes("search") ? (
                            <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                          ) : step.type.includes("code") ? (
                            <Code2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : (
                            <Braces className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                          )}
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-slate-200">
                              {step.type}
                            </div>
                            <div className="break-words text-slate-400">{step.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-xs font-medium text-emerald-300">
                      {t("Validated JSON Output", "Output JSON Validato")}
                    </div>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-emerald-200">
                      {r.parsedJson
                        ? JSON.stringify(r.parsedJson, null, 2)
                        : r.outputText}
                    </pre>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
