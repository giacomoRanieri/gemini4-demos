"use client";

import { useState } from "react";
import { Brain, Cpu, Layers, Radio, Wrench } from "lucide-react";
import { ApiKeyBanner } from "@/components/ApiKeyBanner";
import { ModelArena } from "@/components/ModelArena";
import { ThinkingLab } from "@/components/ThinkingLab";
import { LongContextDecode } from "@/components/LongContextDecode";
import { AgenticTools } from "@/components/AgenticTools";
import { GeminiLiveStudio } from "@/components/GeminiLiveStudio";
import { LanguageToggle, LocaleProvider, useLocale } from "@/lib/i18n";

const TABS = [
  { id: "arena", en: "Model Arena", it: "Arena Modelli", icon: Cpu },
  { id: "thinking", en: "Thinking Lab", it: "Thinking Lab", icon: Brain },
  { id: "long-context", en: "1M Context & Long Decode", it: "Contesto 1M & Long Decode", icon: Layers },
  { id: "agentic", en: "Agentic Tools + JSON", it: "Tool Agentici + JSON", icon: Wrench },
  { id: "live", en: "Gemini 4 Live", it: "Gemini 4 Live", icon: Radio },
] as const;

type TabId = (typeof TABS)[number]["id"];

function ShowcaseContent() {
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<TabId>("arena");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-slate-800 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              Interactions API · @google/genai
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
              {t("Gemini 4 Capabilities Showcase", "Showcase Capacità Gemini 4")}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Comparing Gemini 4 Carbon, Neon, Hydrogen, Gemini 4 Live, and previous-generation Gemini 3.5 Flash-Lite.",
                "Confronto tra Gemini 4 Carbon, Neon, Hydrogen, Gemini 4 Live e la generazione precedente Gemini 3.5 Flash-Lite."
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageToggle />
            <ApiKeyBanner />
          </div>
        </div>

        <nav className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(tab.en, tab.it)}
              </button>
            );
          })}
        </nav>
      </header>

      <section className="mt-6">
        {activeTab === "arena" && <ModelArena />}
        {activeTab === "thinking" && <ThinkingLab />}
        {activeTab === "long-context" && <LongContextDecode />}
        {activeTab === "agentic" && <AgenticTools />}
        {activeTab === "live" && <GeminiLiveStudio />}
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <LocaleProvider>
      <ShowcaseContent />
    </LocaleProvider>
  );
}
