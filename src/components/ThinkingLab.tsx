"use client";

import { useEffect, useState } from "react";
import { Brain, Play } from "lucide-react";
import { pickLocale, THINKING_PRESETS } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";
import { MarkdownView } from "@/components/MarkdownView";

interface ThinkingRun {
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

export function ThinkingLab() {
  const { locale, t } = useLocale();
  const [model, setModel] = useState<"gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon">(
    "gemini-4-hydrogen"
  );
  const [selectedPreset, setSelectedPreset] = useState(THINKING_PRESETS[0].id);
  const [prompt, setPrompt] = useState(() => pickLocale(THINKING_PRESETS[0].prompt, locale));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<ThinkingRun[]>([]);

  useEffect(() => {
    const active = THINKING_PRESETS.find((p) => p.id === selectedPreset);
    if (!active) return;
    setPrompt((current) => {
      const isPreset = THINKING_PRESETS.some(
        (p) => current === p.prompt.en || current === p.prompt.it
      );
      return isPreset ? pickLocale(active.prompt, locale) : current;
    });
  }, [locale, selectedPreset]);

  async function runSweep() {
    setLoading(true);
    setError(null);
    setRuns([]);
    try {
      const res = await fetch("/api/thinking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Thinking sweep failed", "Test Thinking fallito"));
      setRuns(data.runs || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const maxTokens = Math.max(
    1,
    ...runs.map((r) => r.usage.thoughtTokens + r.usage.outputTokens)
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {t("Tunable Thinking Effort Lab", "Laboratorio Sforzo di Thinking Regolabile")}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Sweep a single Gemini 4 model across all supported ",
                "Esegui lo stesso modello Gemini 4 su tutti i livelli di "
              )}
              <code>thinking_level</code>{" "}
              {t(
                "values (low → medium → high → xhigh on Hydrogen/Neon) to see the exact latency, thought-token, and accuracy curve.",
                "(low → medium → high → xhigh su Hydrogen/Neon) per osservare la curva tra latenza, thinking token e qualità."
              )}
            </p>
          </div>
          <select
            value={model}
            onChange={(e) =>
              setModel(
                e.target.value as "gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon"
              )
            }
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white"
          >
            <option value="gemini-4-hydrogen">gemini-4-hydrogen (low / medium / high / xhigh)</option>
            <option value="gemini-4-neon">gemini-4-neon (low / medium / high / xhigh)</option>
            <option value="gemini-4-carbon">gemini-4-carbon (low / medium / high)</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {THINKING_PRESETS.map((p) => (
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
            onClick={runSweep}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Sweeping thinking levels...", "Esecuzione sweep in corso...")
              : t("Run Thinking Sweep", "Avvia Thinking Sweep")}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {runs.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {runs.map((r) => {
              const totalGen = r.usage.thoughtTokens + r.usage.outputTokens;
              return (
                <div
                  key={r.thinkingLevel}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold uppercase text-cyan-300">
                      <Brain className="h-4 w-4" />
                      {r.thinkingLevel}
                    </span>
                    <span className="font-mono text-xs text-slate-300">
                      {(r.latencyMs / 1000).toFixed(2)}s
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>{t("Thought tokens", "Thinking token")}</span>
                      <span className="font-mono text-amber-300">{r.usage.thoughtTokens}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t("Output tokens", "Output token")}</span>
                      <span className="font-mono text-slate-200">{r.usage.outputTokens}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t("Est. cost", "Costo stimato")}</span>
                      <span className="font-mono text-emerald-300">
                        ${r.estimatedCostUsd.toFixed(5)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-cyan-400"
                      style={{ width: `${Math.max(6, (totalGen / maxTokens) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {runs.map((r) => (
              <div
                key={r.thinkingLevel}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {t("Level:", "Livello:")} {r.thinkingLevel}
                </h3>
                {r.error ? (
                  <p className="mt-2 text-xs text-rose-300">{r.error}</p>
                ) : (
                  <div className="mt-2 max-h-96 overflow-auto">
                    <MarkdownView content={r.outputText} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
