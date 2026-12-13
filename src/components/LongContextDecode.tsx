"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Play, Sparkles, Upload } from "lucide-react";
import { LONG_CONTEXT_BUNDLE, pickLocale } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";
import { MarkdownView } from "@/components/MarkdownView";

interface UploadedAttachment {
  name: string;
  mimeType: string;
  base64Data: string;
}

export function LongContextDecode() {
  const { locale, t } = useLocale();
  const [model, setModel] = useState<"gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon">(
    "gemini-4-hydrogen"
  );
  const [contextText, setContextText] = useState(() =>
    pickLocale(LONG_CONTEXT_BUNDLE.documents, locale)
  );
  const [prompt, setPrompt] = useState(() => pickLocale(LONG_CONTEXT_BUNDLE.prompt, locale));
  const [maxOutputTokens, setMaxOutputTokens] = useState(8192);
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    status: string;
    latencyMs: number;
    outputText: string;
    usage: { inputTokens: number; outputTokens: number; thoughtTokens: number; totalTokens: number };
    estimatedCostUsd: number;
  } | null>(null);

  useEffect(() => {
    setContextText((current) => {
      const isPreset =
        current === LONG_CONTEXT_BUNDLE.documents.en ||
        current === LONG_CONTEXT_BUNDLE.documents.it;
      return isPreset ? pickLocale(LONG_CONTEXT_BUNDLE.documents, locale) : current;
    });
    setPrompt((current) => {
      const isPreset =
        current === LONG_CONTEXT_BUNDLE.prompt.en ||
        current === LONG_CONTEXT_BUNDLE.prompt.it;
      return isPreset ? pickLocale(LONG_CONTEXT_BUNDLE.prompt, locale) : current;
    });
  }, [locale]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const loaded: UploadedAttachment[] = [];
    for (const file of Array.from(files).slice(0, 5)) {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      loaded.push({
        name: file.name,
        mimeType: file.type || "text/plain",
        base64Data: btoa(binary),
      });
    }
    setAttachments((prev) => [...prev, ...loaded].slice(0, 5));
  }

  async function loadSamplePdf() {
    setError(null);
    try {
      const res = await fetch("/samples/rfc-042-novapay-architecture.pdf");
      if (!res.ok) throw new Error("Failed to fetch sample PDF");
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const sample: UploadedAttachment = {
        name: "rfc-042-novapay-architecture.pdf",
        mimeType: "application/pdf",
        base64Data: btoa(binary),
      };
      setAttachments((prev) => {
        const filtered = prev.filter((a) => a.name !== sample.name);
        return [...filtered, sample].slice(0, 5);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function runLongDecode() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/long-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt,
          contextText,
          maxOutputTokens,
          attachments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Long context request failed", "Richiesta Long Context fallita"));
      setResult(data);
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
              {t("1M Multimodal Context & Long Decode", "Contesto Multimodale 1M & Long Decode")}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Feed dense specs, source modules, PDFs, or images into Gemini 4's unified 1,048,576-token window and generate large multi-part engineering deliverables.",
                "Inserisci specifiche dense, moduli di codice, PDF o immagini nella finestra unificata da 1.048.576 token di Gemini 4 e genera deliverable estesi."
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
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
            <select
              value={maxOutputTokens}
              onChange={(e) => setMaxOutputTokens(Number(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value={4096}>{t("Max output: 4,096", "Output max: 4.096")}</option>
              <option value={8192}>{t("Max output: 8,192", "Output max: 8.192")}</option>
              <option value={16384}>{t("Max output: 16,384", "Output max: 16.384")}</option>
              <option value={32768}>{t("Max output: 32,768", "Output max: 32.768")}</option>
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {t("Context Bundle", "Bundle di Contesto")} ({pickLocale(LONG_CONTEXT_BUNDLE.title, locale)})
            </label>
            <textarea
              value={contextText}
              onChange={(e) => setContextText(e.target.value)}
              rows={9}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col justify-between gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                {t("Long-Decode Instruction", "Istruzione Long-Decode")}
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={5}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3">
              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <Upload className="h-4 w-4 text-cyan-400" />
                  {t(
                    "Optional: attach PDF, images, or code files (max 5)",
                    "Opzionale: allega PDF, immagini o file di codice (max 5)"
                  )}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.txt,.ts,.tsx,.js,.json,.md,image/*"
                  onChange={(e) => handleFiles(e.target.files)}
                  className="hidden"
                />
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200">
                  {t("Browse", "Sfoglia")}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2">
                <button
                  type="button"
                  onClick={loadSamplePdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20"
                >
                  <Sparkles className="h-3 w-3" />
                  {t("Load sample PDF (RFC-042)", "Carica PDF di esempio (RFC-042)")}
                </button>
                <a
                  href="/samples/rfc-042-novapay-architecture.pdf"
                  download="rfc-042-novapay-architecture.pdf"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 transition hover:text-white"
                >
                  <Download className="h-3 w-3" />
                  {t("Download sample PDF", "Scarica PDF")}
                </a>
              </div>

              {attachments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {attachments.map((att, idx) => (
                    <span
                      key={`${att.name}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-cyan-200"
                    >
                      <FileText className="h-3 w-3" />
                      {att.name}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAttachments([])}
                    className="text-[11px] text-rose-300 hover:underline"
                  >
                    {t("Clear", "Pulisci")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={runLongDecode}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Synthesizing deliverable...", "Sintesi deliverable in corso...")
              : t("Run Long Decode", "Esegui Long Decode")}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 text-xs text-slate-300">
            <span>
              {t("Status:", "Stato:")} <strong className="text-emerald-300">{result.status}</strong>{" "}
              · {t("Latency:", "Latenza:")}{" "}
              <strong>{(result.latencyMs / 1000).toFixed(2)}s</strong>
            </span>
            <span className="font-mono">
              in={result.usage.inputTokens} | out={result.usage.outputTokens} | thought=
              {result.usage.thoughtTokens} | est=${result.estimatedCostUsd.toFixed(5)}
            </span>
          </div>
          <div className="mt-4 max-h-[36rem] overflow-auto">
            <MarkdownView content={result.outputText} />
          </div>
        </div>
      )}
    </div>
  );
}
