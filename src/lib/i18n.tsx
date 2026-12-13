"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Languages } from "lucide-react";

export type Locale = "en" | "it";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (en: string, it: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Always start with "en" on SSR to guarantee hydration parity
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("demo_locale");
      if (saved === "en" || saved === "it") {
        setLocaleState(saved);
        return;
      }
      if (window.navigator.language?.toLowerCase().startsWith("it")) {
        setLocaleState("it");
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    try {
      window.localStorage.setItem("demo_locale", next);
    } catch {
      // Ignore storage access errors
    }
  }

  function t(en: string, it: string): string {
    return locale === "it" ? it : en;
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  return (
    <div
      role="group"
      aria-label="Language selector"
      className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/90 p-1 text-xs"
    >
      <Languages className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
          locale === "en"
            ? "bg-slate-200 text-slate-950"
            : "text-slate-400 hover:text-white"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("it")}
        className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
          locale === "it"
            ? "bg-slate-200 text-slate-950"
            : "text-slate-400 hover:text-white"
        }`}
      >
        IT
      </button>
    </div>
  );
}
