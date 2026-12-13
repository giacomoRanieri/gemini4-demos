"use client";

import { useEffect, useRef, useState } from "react";
import { Languages, Mic, MicOff, PhoneOff, Radio, Send } from "lucide-react";
import { LIVE_TRANSLATE_LANGUAGES, LIVE_VOICE_PRESETS } from "@/lib/models";
import { useLocale } from "@/lib/i18n";

interface TranscriptEntry {
  role: "user" | "model" | "system";
  text: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToInt16(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Int16Array {
  const targetRate = 16000;
  if (inputSampleRate === targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = inputSampleRate / targetRate;
  const newLength = Math.floor(input.length / ratio);
  const out = new Int16Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const idx = Math.floor(i * ratio);
    const s = Math.max(-1, Math.min(1, input[idx]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

export function GeminiLiveStudio() {
  const { locale, t } = useLocale();
  const [mode, setMode] = useState<"live" | "translate">("live");
  const [thinkingLevel, setThinkingLevel] = useState<"MINIMAL" | "MEDIUM" | "HIGH">("MINIMAL");
  const [voiceName, setVoiceName] = useState<string>("Puck");
  const [targetLang, setTargetLang] = useState<string>("it");
  const [echoTarget, setEchoTarget] = useState(true);
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  const [micActive, setMicActive] = useState(false);
  const [interactionStatus, setInteractionStatus] = useState<string>("IDLE");
  const [textInput, setTextInput] = useState("");
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  useEffect(() => {
    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function appendTranscript(role: TranscriptEntry["role"], text: string) {
    if (!text.trim()) return;
    setTranscripts((prev) => [...prev.slice(-60), { role, text }]);
  }

  function playPcm24k(base64Audio: string) {
    if (!playbackCtxRef.current) {
      playbackCtxRef.current = new AudioContext({ sampleRate: 24000 });
      nextPlayTimeRef.current = playbackCtxRef.current.currentTime;
    }
    const ctx = playbackCtxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const pcm16 = base64ToInt16(base64Audio);
    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) {
      float32[i] = pcm16[i] / 32768;
    }
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;
  }

  async function connect() {
    setError(null);
    setStatus("connecting");
    try {
      const res = await fetch("/api/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok || !data.tokenName) {
        throw new Error(data.error || "Failed to mint ephemeral token");
      }

      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(
        data.tokenName
      )}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        const model = mode === "live" ? "models/gemini-4-live" : "models/gemini-4-live-translate";
        const setupPayload =
          mode === "live"
            ? {
                setup: {
                  model,
                  inputAudioTranscription: {},
                  outputAudioTranscription: {},
                  systemInstruction: {
                    parts: [
                      {
                        text:
                          locale === "it"
                            ? "Sei Gemini 4 Live all'interno di una demo per sviluppatori. Rispondi in italiano in modo naturale, conciso e tecnicamente preciso."
                            : "You are Gemini 4 Live inside a developer demo. Keep spoken responses crisp, natural, and technically accurate.",
                      },
                    ],
                  },
                  generationConfig: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName },
                      },
                    },
                    thinkingConfig: {
                      thinkingLevel,
                    },
                  },
                },
              }
            : {
                setup: {
                  model,
                  inputAudioTranscription: {},
                  outputAudioTranscription: {},
                  generationConfig: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName },
                      },
                    },
                    translationConfig: {
                      targetLanguageCode: targetLang,
                      echoTargetLanguage: echoTarget,
                    },
                  },
                },
              };

        ws.send(JSON.stringify(setupPayload));
        setStatus("connected");
        appendTranscript(
          "system",
          mode === "live"
            ? `Connected to gemini-4-live (voice=${voiceName}, thinking=${thinkingLevel})`
            : `Connected to gemini-4-live-translate (target=${targetLang}, voice=${voiceName})`
        );
      };

      ws.onmessage = async (event) => {
        try {
          const raw =
            typeof event.data === "string"
              ? event.data
              : await (event.data as Blob).text();
          const msg = JSON.parse(raw);
          const sc = msg.serverContent;
          if (!sc) return;

          if (sc.interactionStatus) {
            setInteractionStatus(sc.interactionStatus);
          }
          if (sc.inputTranscription?.text) {
            appendTranscript("user", sc.inputTranscription.text);
          }
          if (sc.outputTranscription?.text) {
            appendTranscript("model", sc.outputTranscription.text);
          }
          const parts = sc.modelTurn?.parts;
          if (Array.isArray(parts)) {
            for (const part of parts) {
              if (part.inlineData?.data) {
                playPcm24k(part.inlineData.data);
              }
              if (part.text) {
                appendTranscript("model", part.text);
              }
            }
          }
        } catch (err) {
          console.error("Live message parse error:", err);
        }
      };

      ws.onerror = () => {
        setError(
          t(
            "Live WebSocket error. Check console or verify Paid/Live API access.",
            "Errore WebSocket Live. Controlla la console o verifica i permessi Live API."
          )
        );
      };

      ws.onclose = (ev) => {
        stopMic();
        setStatus("disconnected");
        appendTranscript("system", `Session closed (${ev.reason || ev.code})`);
      };
    } catch (e) {
      setStatus("disconnected");
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function disconnect() {
    stopMic();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (playbackCtxRef.current) {
      void playbackCtxRef.current.close();
      playbackCtxRef.current = null;
    }
    setStatus("disconnected");
  }

  async function startMic() {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      micCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        const floatSamples = e.inputBuffer.getChannelData(0);
        const pcm16 = downsampleTo16k(floatSamples, ctx.sampleRate);
        const b64 = arrayBufferToBase64(pcm16.buffer as ArrayBuffer);
        wsRef.current.send(
          JSON.stringify({
            realtimeInput: {
              audio: {
                data: b64,
                mimeType: "audio/pcm;rate=16000",
              },
            },
          })
        );
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      setMicActive(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : t("Microphone access denied", "Accesso al microfono negato")
      );
    }
  }

  function stopMic() {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close();
      micCtxRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }
    setMicActive(false);
  }

  function sendTextTurn() {
    if (
      !textInput.trim() ||
      !wsRef.current ||
      wsRef.current.readyState !== WebSocket.OPEN ||
      mode === "translate"
    ) {
      return;
    }
    const txt = textInput.trim();
    wsRef.current.send(
      JSON.stringify({
        realtimeInput: {
          text: txt,
        },
      })
    );
    appendTranscript("user", txt);
    setTextInput("");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {t("Gemini 4 Live & Live Translate Studio", "Studio Gemini 4 Live & Live Translate")}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Direct browser-to-Gemini WebSocket via short-lived v1beta ephemeral tokens (16kHz PCM mic input → 24kHz PCM spoken output).",
                "WebSocket diretto browser-Gemini tramite token effimeri v1beta (input microfono PCM 16kHz → output vocale PCM 24kHz)."
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={status !== "disconnected"}
              onClick={() => setMode("live")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                mode === "live"
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-800 bg-slate-950 text-slate-400"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              gemini-4-live
            </button>
            <button
              type="button"
              disabled={status !== "disconnected"}
              onClick={() => setMode("translate")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                mode === "translate"
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-800 bg-slate-950 text-slate-400"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              gemini-4-live-translate
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              {t("Preset Voice (2,000+ supported)", "Voce Preset (2.000+ supportate)")}
            </label>
            <select
              disabled={status !== "disconnected"}
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {LIVE_VOICE_PRESETS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {mode === "live" ? (
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                {t("Reasoning Mode (Fast vs Background)", "Modalità Ragionamento (Fast vs Background)")}
              </label>
              <select
                disabled={status !== "disconnected"}
                value={thinkingLevel}
                onChange={(e) =>
                  setThinkingLevel(e.target.value as "MINIMAL" | "MEDIUM" | "HIGH")
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="MINIMAL">
                  {t("MINIMAL (Fastest Time-to-First-Audio)", "MINIMAL (Audio più rapido)")}
                </option>
                <option value="MEDIUM">
                  {t("MEDIUM (Background Reasoning)", "MEDIUM (Ragionamento in background)")}
                </option>
                <option value="HIGH">
                  {t("HIGH (Deep Background Reasoning)", "HIGH (Ragionamento profondo)")}
                </option>
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                {t("Target Language", "Lingua di Destinazione")}
              </label>
              <select
                disabled={status !== "disconnected"}
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                {LIVE_TRANSLATE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-end gap-2">
            {status === "disconnected" ? (
              <button
                type="button"
                onClick={connect}
                className="w-full rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                {t("Connect Live Session", "Connetti Sessione Live")}
              </button>
            ) : (
              <button
                type="button"
                onClick={disconnect}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                {t("Disconnect", "Disconnetti")}
              </button>
            )}
          </div>
        </div>

        {mode === "translate" && (
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              disabled={status !== "disconnected"}
              checked={echoTarget}
              onChange={(e) => setEchoTarget(e.target.checked)}
            />
            <code>echoTargetLanguage</code>{" "}
            {t(
              "(audio-only input; translates continuously as you speak)",
              "(solo input audio; traduce in streaming continuo mentre parli)"
            )}
          </label>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center gap-3 text-xs">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === "connected"
                  ? "bg-emerald-400"
                  : status === "connecting"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-slate-600"
              }`}
            />
            <span className="font-mono text-slate-300">
              {t("Session:", "Sessione:")} {status}
            </span>
            {mode === "live" && (
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                interaction_status: {interactionStatus}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={status !== "connected"}
            onClick={micActive ? stopMic : startMic}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-40 ${
              micActive
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            }`}
          >
            {micActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {micActive
              ? t("Mute Mic", "Disattiva Microfono")
              : t("Start Microphone", "Attiva Microfono")}
          </button>
        </div>

        {mode === "live" && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              disabled={status !== "connected"}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendTextTurn();
              }}
              placeholder={t(
                "Or type a message into the active Gemini 4 Live session...",
                "Oppure scrivi un messaggio nella sessione Gemini 4 Live attiva..."
              )}
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={status !== "connected" || !textInput.trim()}
              onClick={sendTextTurn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              {t("Send", "Invia")}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t("Live Audio & Text Transcript Stream", "Stream Trascrizioni Audio & Testo Live")}
        </div>
        <div className="max-h-80 space-y-2 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
          {transcripts.length === 0 ? (
            <p className="text-slate-500">
              {t(
                "Connect a session and start speaking or send text to see real-time input/output transcriptions here.",
                "Connetti una sessione e inizia a parlare o invia un testo per vedere le trascrizioni in tempo reale."
              )}
            </p>
          ) : (
            transcripts.map((item, i) => (
              <div
                key={i}
                className={`rounded-lg px-2.5 py-1.5 ${
                  item.role === "user"
                    ? "bg-cyan-500/10 text-cyan-200"
                    : item.role === "model"
                      ? "bg-emerald-500/10 text-emerald-200"
                      : "bg-slate-900 text-slate-400 italic"
                }`}
              >
                <span className="mr-2 font-mono text-[10px] uppercase opacity-75">
                  {item.role}:
                </span>
                {item.text}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
