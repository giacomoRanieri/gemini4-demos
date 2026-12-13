"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useLocale } from "@/lib/i18n";

interface MarkdownViewProps {
  content: string;
  className?: string;
  compact?: boolean;
}

export function MarkdownView({
  content,
  className = "",
  compact = false,
}: MarkdownViewProps) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard might be unavailable in non-secure contexts
    }
  }

  return (
    <div
      className={
        compact
          ? `min-w-0 text-xs leading-relaxed text-slate-200 ${className}`
          : `min-w-0 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-xs leading-relaxed text-slate-200 ${className}`
      }
    >
      {!compact && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            title={t("Copy Markdown", "Copia Markdown")}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">{t("Copied", "Copiato")}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{t("Copy", "Copia")}</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="min-w-0 space-y-2.5 break-words">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="mt-3 border-b border-slate-800 pb-1 text-base font-bold text-white first:mt-0">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mt-3 text-sm font-bold text-white first:mt-0">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="mt-2.5 text-xs font-bold uppercase tracking-wide text-cyan-300 first:mt-0">
                {children}
              </h3>
            ),
            h4: ({ children }) => (
              <h4 className="mt-2 text-xs font-semibold text-slate-100 first:mt-0">
                {children}
              </h4>
            ),
            p: ({ children }) => <p className="leading-relaxed text-slate-200">{children}</p>,
            ul: ({ children }) => (
              <ul className="list-disc space-y-1 pl-5 text-slate-200">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal space-y-1 pl-5 text-slate-200">{children}</ol>
            ),
            li: ({ children }) => <li className="leading-relaxed">{children}</li>,
            blockquote: ({ children }) => (
              <blockquote className="border-l-2 border-cyan-500/60 bg-slate-900/60 py-1 pl-3 italic text-slate-300">
                {children}
              </blockquote>
            ),
            hr: () => <hr className="my-3 border-slate-800" />,
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-300 underline decoration-cyan-500/50 underline-offset-2 hover:text-cyan-200"
              >
                {children}
              </a>
            ),
            pre: ({ children }) => (
              <pre className="my-2 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/95 p-3 font-mono text-[11px] leading-snug text-slate-100">
                {children}
              </pre>
            ),
            code: ({ className: codeClass, children }) => {
              const isBlock = Boolean(codeClass && codeClass.includes("language-"));
              if (isBlock) {
                return <code className={codeClass}>{children}</code>;
              }
              return (
                <code className="break-all rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                  {children}
                </code>
              );
            },
            table: ({ children }) => (
              <div className="my-2 overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full border-collapse text-left text-[11px]">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="bg-slate-900 text-slate-300">{children}</thead>
            ),
            th: ({ children }) => (
              <th className="border-b border-slate-800 px-2.5 py-1.5 font-semibold">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border-b border-slate-800/60 px-2.5 py-1.5 text-slate-200">
                {children}
              </td>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}
