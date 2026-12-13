export type Locale = "en" | "it";

export interface LocalizedText {
  en: string;
  it: string;
}

export function pickLocale(text: LocalizedText, locale: Locale): string {
  return locale === "it" ? text.it : text.en;
}

export interface ArenaPreset {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
  description: LocalizedText;
  prompt: LocalizedText;
}

export const ARENA_PRESETS: ArenaPreset[] = [
  {
    id: "race-condition",
    title: {
      en: "Distributed Lock & Retry Race Audit",
      it: "Audit Lock Distribuito & Race Condition",
    },
    category: {
      en: "Systems Engineering",
      it: "Ingegneria dei Sistemi",
    },
    description: {
      en: "Spot subtle concurrency hazards in a payment idempotency worker and produce a deadlock-free redesign.",
      it: "Individua bug sottili di concorrenza in un worker di pagamento idempotente e proponi una soluzione sicura.",
    },
    prompt: {
      en: `Audit the following TypeScript pseudo-service for subtle concurrency, idempotency, and lease-expiry bugs. List every failure mode in priority order and write a corrected implementation with bounded exponential backoff + fencing tokens:

\`\`\`ts
async function processPaymentJob(jobId: string) {
  const existing = await db.query("SELECT status FROM jobs WHERE id = $1", [jobId]);
  if (existing?.status === "COMPLETED") return;

  const locked = await redis.set(\`lock:\${jobId}\`, "1", "NX", "EX", 10);
  if (!locked) return;

  try {
    const payment = await stripe.charges.create({ amount: 5000, currency: "usd" });
    await db.query("UPDATE jobs SET status = 'COMPLETED', charge_id = $2 WHERE id = $1", [jobId, payment.id]);
  } finally {
    await redis.del(\`lock:\${jobId}\`);
  }
}
\`\`\``,
      it: `Analizza questo pseudo-servizio TypeScript cercando bug sottili di concorrenza, idempotenza e scadenza del lease. Elenca ogni scenario di guasto in ordine di priorità e scrivi un'implementazione corretta con exponential backoff limitato e fencing token:

\`\`\`ts
async function processPaymentJob(jobId: string) {
  const existing = await db.query("SELECT status FROM jobs WHERE id = $1", [jobId]);
  if (existing?.status === "COMPLETED") return;

  const locked = await redis.set(\`lock:\${jobId}\`, "1", "NX", "EX", 10);
  if (!locked) return;

  try {
    const payment = await stripe.charges.create({ amount: 5000, currency: "usd" });
    await db.query("UPDATE jobs SET status = 'COMPLETED', charge_id = $2 WHERE id = $1", [jobId, payment.id]);
  } finally {
    await redis.del(\`lock:\${jobId}\`);
  }
}
\`\`\``,
    },
  },
  {
    id: "constraint-logic",
    title: {
      en: "Multi-Constraint Scheduler Puzzle",
      it: "Puzzle Logico con Vincoli Multipli",
    },
    category: {
      en: "Formal Reasoning",
      it: "Ragionamento Formale",
    },
    description: {
      en: "Tests pure deductive reasoning where low-effort models frequently violate edge constraints.",
      it: "Mette alla prova il ragionamento deduttivo puro dove i modelli con poco ragionamento violano i vincoli.",
    },
    prompt: {
      en: `Four microservices (Auth, Billing, Ledger, Notify) must be deployed across 4 sequential windows (W1, W2, W3, W4), one per window, by 4 engineers (Ada, Bruno, Chloe, Dario).
Constraints:
1. Ledger cannot deploy in W1 or W4.
2. Auth must deploy strictly before Billing, and not in adjacent windows.
3. Ada deploys immediately after Dario's service, and Ada does not deploy Notify.
4. Chloe deploys Billing, and Bruno does not deploy in W1.
5. If Notify deploys in W4, then Dario must deploy Auth.

Find ALL valid (Window -> Service -> Engineer) schedules, prove why no other schedules exist, and list the final answer concisely.`,
      it: `Quattro microservizi (Auth, Billing, Ledger, Notify) devono essere rilasciati in 4 finestre sequenziali (W1, W2, W3, W4), uno per finestra, da 4 ingegneri (Ada, Bruno, Chloe, Dario).
Vincoli:
1. Ledger non può andare in W1 né in W4.
2. Auth deve essere rilasciato strettamente prima di Billing, e non in finestre adiacenti.
3. Ada rilascia subito dopo il servizio di Dario, e Ada non rilascia Notify.
4. Chloe rilascia Billing, e Bruno non rilascia in W1.
5. Se Notify viene rilasciato in W4, allora Dario deve rilasciare Auth.

Trova TUTTE le pianificazioni valide (Finestra -> Servizio -> Ingegnere), dimostra perché non ne esistono altre e riassumi la risposta finale in modo chiaro.`,
    },
  },
  {
    id: "arch-tradeoff",
    title: {
      en: "Multi-Region Active-Active Architecture",
      it: "Architettura Multi-Region Active-Active",
    },
    category: {
      en: "Architecture",
      it: "Architettura",
    },
    description: {
      en: "Evaluate consistency, RPO/RTO, and cost trade-offs under concrete latency and compliance constraints.",
      it: "Valuta compromessi di consistenza, RPO/RTO e costi sotto vincoli reali di latenza e compliance.",
    },
    prompt: {
      en: `Design an active-active European fintech ledger spanning eu-west1 and eu-central1 with:
- Strict EU data residency (GDPR)
- P99 write latency < 85ms for local users
- Zero double-spend guarantee during a full single-region network partition
- Automated reconciliation after split-brain recovery

Compare two concrete architectural options (Consensus-based vs Partitioned Home-Region Ownership), give exact failure-mode tables, and recommend one with clear operational runbooks.`,
      it: `Progetta un ledger fintech europeo active-active tra eu-west1 ed eu-central1 con:
- Residenza dati stretta in UE (GDPR)
- Latenza P99 in scrittura < 85ms per gli utenti locali
- Garanzia zero double-spend durante una partizione di rete completa di una regione
- Riconciliazione automatica dopo il ripristino da split-brain

Confronta due opzioni architetturali concrete (basata su Consenso vs Partitioned Home-Region Ownership), includi una tabella dei failure mode e raccomanda una soluzione con runbook operativi chiari.`,
    },
  },
];

export const THINKING_PRESETS: Array<{
  id: string;
  title: LocalizedText;
  prompt: LocalizedText;
}> = [
  {
    id: "sql-window",
    title: {
      en: "Subtle SQL Window & Null Semantics",
      it: "Semantica SQL Window & Edge Case NULL",
    },
    prompt: {
      en: `Given a PostgreSQL table \`ledger_events(account_id, event_ts, amount_cents, status)\` where \`status\` can be 'POSTED', 'PENDING', or 'REVERSED', write a single query returning each account's running settled balance, 7-day rolling velocity excluding reversed pairs, and flag any account whose posted balance ever dropped below zero intraday. Explain every subtle edge case (ties in event_ts, NULLs, reversed events arriving out of order).`,
      it: `Data una tabella PostgreSQL \`ledger_events(account_id, event_ts, amount_cents, status)\` in cui \`status\` può essere 'POSTED', 'PENDING' o 'REVERSED', scrivi un'unica query che restituisca il saldo cumulativo consolidato di ogni account, la velocity mobile a 7 giorni escludendo le coppie stornate e un flag per gli account il cui saldo consolidato sia mai sceso sotto zero intraday. Spiega tutti i casi limite (parità su event_ts, NULL, eventi stornati fuori ordine).`,
    },
  },
  {
    id: "algo-dp",
    title: {
      en: "Optimal Batch Packing with Deadlines",
      it: "Scheduling Ottimo con Scadenze e Penali",
    },
    prompt: {
      en: `We have N jobs, each with duration d_i, deadline t_i, and penalty p_i if missed. Prove whether greedy-by-deadline or greedy-by-penalty-density is optimal, construct a minimal counterexample where both fail, and write an exact O(N * sum(d_i)) dynamic programming algorithm in TypeScript.`,
      it: `Abbiamo N job, ciascuno con durata d_i, scadenza t_i e penale p_i se mancata. Dimostra se gli approcci greedy per scadenza o per densità di penale sono ottimali, costruisci un controesempio minimo in cui entrambi falliscono e scrivi un algoritmo esatto di programmazione dinamica O(N * sum(d_i)) in TypeScript.`,
    },
  },
];

export const LONG_CONTEXT_BUNDLE = {
  title: {
    en: "NovaPay Settlement Engine (Microservice + RFC-042 Spec)",
    it: "NovaPay Settlement Engine (Microservizio + Specifica RFC-042)",
  },
  prompt: {
    en: `You are given the complete architecture specification (RFC-042) and three core source modules of the NovaPay Settlement Engine below (plus any attached PDF/files).
Produce a comprehensive engineering deliverable containing:
1. Cross-document inconsistency audit (places where the code violates RFC-042).
2. A complete TypeScript refactor of \`SettlementCoordinator\` enforcing RFC-042 invariants (idempotency keys, outbox pattern, deterministic rounding in integer cents, and circuit breaker states).
3. A complete Vitest test suite covering happy path, partial settlement, network timeout retry, and clock-skew edge cases.
4. Production rollout & rollback checklist.`,
    it: `Qui sotto trovi la specifica architetturale completa (RFC-042) e i moduli sorgente principali del NovaPay Settlement Engine (più eventuali PDF/file allegati).
Produci un deliverable tecnico completo che includa:
1. Audit delle inconsistenze tra documenti (punti in cui il codice viola la RFC-042).
2. Refactor completo in TypeScript di \`SettlementCoordinator\` che rispetti gli invarianti RFC-042 (chiavi di idempotenza, pattern outbox, arrotondamento deterministico in centesimi interi e stati del circuit breaker).
3. Suite di test Vitest completa per happy path, settlement parziale, retry su timeout di rete e casi limite di clock-skew.
4. Checklist di rollout e rollback in produzione.`,
  },
  documents: {
    en: `=== DOCUMENT 1: RFC-042 SETTLEMENT INVARIANTS ===
RFC-042: NovaPay Multi-Currency Settlement Protocol
1. Monetary Precision: All internal arithmetic MUST use integer minor units (cents/pence) with BigInt or safe integer bounds. Floating-point multiplication by FX rates MUST use half-even (banker's) rounding to nearest minor unit.
2. Idempotency: Every batch submission carries an \`idempotencyKey\`. Replays within 24 hours with identical payload hash return the cached receipt; replays with different payload hash MUST fail with HTTP 409 Conflict (never silently overwrite).
3. Transactional Outbox: Ledger balance updates and settlement webhook emission MUST be atomic via a \`settlement_outbox\` table in the same SQL transaction. Direct async HTTP calls inside DB transactions are strictly forbidden.
4. Circuit Breaker: Downstream clearing house timeouts (> 2500ms) trip the breaker after 5 consecutive failures for 30s (half-open allows 1 probe request).

=== DOCUMENT 2: src/settlement/coordinator.ts ===
export class SettlementCoordinator {
  constructor(private db: any, private clearingClient: any, private webhookUrl: string) {}

  async settleBatch(batchId: string, items: Array<{ id: string; amount: number; fxRate: number }>) {
    let total = 0;
    for (const item of items) {
      total += Math.round(item.amount * item.fxRate); // BUG: standard round, not half-even; no idempotency check
    }
    await this.db.transaction(async (tx: any) => {
      await tx.execute("UPDATE accounts SET balance = balance - $1 WHERE batch = $2", [total, batchId]);
      // BUG: external network I/O inside SQL transaction!
      await fetch(this.webhookUrl, { method: "POST", body: JSON.stringify({ batchId, total }) });
    });
    return await this.clearingClient.submit({ batchId, total });
  }
}

=== DOCUMENT 3: src/settlement/clearing-client.ts ===
export class ClearingClient {
  private failures = 0;
  async submit(payload: { batchId: string; total: number }) {
    try {
      const res = await fetch("https://clearing.internal/submit", {
        method: "POST",
        body: JSON.stringify(payload),
      }); // BUG: no timeout, no circuit breaker state machine (CLOSED/OPEN/HALF_OPEN)
      this.failures = 0;
      return res.json();
    } catch (err) {
      this.failures++;
      throw err;
    }
  }
}`,
    it: `=== DOCUMENTO 1: INVARIANTI DI SETTLEMENT RFC-042 ===
RFC-042: Protocollo di Settlement Multi-Valuta NovaPay
1. Precisione Monetaria: Tutta l'aritmetica interna DEVE usare unità minori intere (centesimi) con BigInt o interi sicuri. La moltiplicazione per tassi FX DEVE applicare arrotondamento half-even (banker's rounding) all'unità minore più vicina.
2. Idempotenza: Ogni invio di batch trasporta una \`idempotencyKey\`. Le ripetizioni entro 24 ore con hash identico restituiscono la ricevuta in cache; ripetizioni con hash diverso DEVONO fallire con HTTP 409 Conflict.
3. Outbox Transazionale: Aggiornamenti di saldo e invio webhook DEVONO essere atomici tramite tabella \`settlement_outbox\` nella stessa transazione SQL. Chiamate HTTP asincrone dentro transazioni DB sono vietate.
4. Circuit Breaker: Timeout verso la clearing house (> 2500ms) aprono il breaker dopo 5 errori consecutivi per 30s (half-open consente 1 sonda).

=== DOCUMENTO 2: src/settlement/coordinator.ts ===
export class SettlementCoordinator {
  constructor(private db: any, private clearingClient: any, private webhookUrl: string) {}

  async settleBatch(batchId: string, items: Array<{ id: string; amount: number; fxRate: number }>) {
    let total = 0;
    for (const item of items) {
      total += Math.round(item.amount * item.fxRate); // BUG: arrotondamento standard non half-even; manca idempotenza
    }
    await this.db.transaction(async (tx: any) => {
      await tx.execute("UPDATE accounts SET balance = balance - $1 WHERE batch = $2", [total, batchId]);
      // BUG: I/O di rete esterno dentro la transazione SQL!
      await fetch(this.webhookUrl, { method: "POST", body: JSON.stringify({ batchId, total }) });
    });
    return await this.clearingClient.submit({ batchId, total });
  }
}

=== DOCUMENTO 3: src/settlement/clearing-client.ts ===
export class ClearingClient {
  private failures = 0;
  async submit(payload: { batchId: string; total: number }) {
    try {
      const res = await fetch("https://clearing.internal/submit", {
        method: "POST",
        body: JSON.stringify(payload),
      }); // BUG: nessun timeout né macchina a stati circuit breaker (CLOSED/OPEN/HALF_OPEN)
      this.failures = 0;
      return res.json();
    } catch (err) {
      this.failures++;
      throw err;
    }
  }
}`,
  },
};

export const AGENTIC_TOOLS_PRESETS: Array<{
  id: string;
  title: LocalizedText;
  prompt: LocalizedText;
}> = [
  {
    id: "ai-models-compute",
    title: {
      en: "Live Web Grounding + Python Quantitative Analysis",
      it: "Ricerca Web Live + Analisi Quantitativa Python",
    },
    prompt: {
      en: "Search the web for the current official Gemini API token pricing of Gemini 4 Carbon, Gemini 4 Neon, and Gemini 4 Hydrogen (per 1M input/output tokens), then use Python code execution to compute the monthly cost of a workload running 45,000 requests/day averaging 3,200 input tokens and 650 output tokens across all three models, plus a 70% Hydrogen / 25% Neon / 5% Carbon routed blend. Return the exact structured JSON.",
      it: "Cerca sul web i prezzi ufficiali correnti per token della Gemini API di Gemini 4 Carbon, Gemini 4 Neon e Gemini 4 Hydrogen (per 1M token input/output), poi usa Python code execution per calcolare il costo mensile di un carico da 45.000 richieste/giorno con media 3.200 token input e 650 token output su tutti e tre i modelli, più un mix instradato al 70% Hydrogen / 25% Neon / 5% Carbon. Restituisci il JSON strutturato esatto (con campi testuali in italiano).",
    },
  },
  {
    id: "cloud-latency-math",
    title: {
      en: "SLA & Error Budget Verification",
      it: "Verifica SLA & Error Budget",
    },
    prompt: {
      en: "Look up standard Google Cloud SLA uptime tiers (99.9%, 99.95%, 99.99%), then use Python code execution to calculate exact monthly and annual allowed downtime in minutes and seconds for each tier, plus the burn rate if an incident lasts 18 minutes in a 30-day month.",
      it: "Cerca i livelli SLA standard di Google Cloud (99.9%, 99.95%, 99.99%), poi usa Python code execution per calcolare il downtime mensile e annuale consentito in minuti e secondi per ciascun livello, più il burn rate se un incidente dura 18 minuti in un mese di 30 giorni. Rispondi nel JSON strutturato con descrizioni in italiano.",
    },
  },
];
