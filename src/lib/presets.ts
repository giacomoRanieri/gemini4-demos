export interface ArenaPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  prompt: string;
}

export const ARENA_PRESETS: ArenaPreset[] = [
  {
    id: "race-condition",
    title: "Distributed Lock & Retry Race Audit",
    category: "Systems Engineering",
    description:
      "Spot subtle concurrency hazards in a payment idempotency worker and produce a deadlock-free redesign.",
    prompt: `Audit the following TypeScript pseudo-service for subtle concurrency, idempotency, and lease-expiry bugs. List every failure mode in priority order and write a corrected implementation with bounded exponential backoff + fencing tokens:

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
  {
    id: "constraint-logic",
    title: "Multi-Constraint Scheduler Puzzle",
    category: "Formal Reasoning",
    description:
      "Tests pure deductive reasoning where low-effort models frequently violate edge constraints.",
    prompt: `Four microservices (Auth, Billing, Ledger, Notify) must be deployed across 4 sequential windows (W1, W2, W3, W4), one per window, by 4 engineers (Ada, Bruno, Chloe, Dario).
Constraints:
1. Ledger cannot deploy in W1 or W4.
2. Auth must deploy strictly before Billing, and not in adjacent windows.
3. Ada deploys immediately after Dario's service, and Ada does not deploy Notify.
4. Chloe deploys Billing, and Bruno does not deploy in W1.
5. If Notify deploys in W4, then Dario must deploy Auth.

Find ALL valid (Window -> Service -> Engineer) schedules, prove why no other schedules exist, and list the final answer concisely.`,
  },
  {
    id: "arch-tradeoff",
    title: "Multi-Region Active-Active Architecture",
    category: "Architecture",
    description:
      "Evaluate consistency, RPO/RTO, and cost trade-offs under concrete latency and compliance constraints.",
    prompt: `Design an active-active European fintech ledger spanning eu-west1 and eu-central1 with:
- Strict EU data residency (GDPR)
- P99 write latency < 85ms for local users
- Zero double-spend guarantee during a full single-region network partition
- Automated reconciliation after split-brain recovery

Compare two concrete architectural options (Consensus-based vs Partitioned Home-Region Ownership), give exact failure-mode tables, and recommend one with clear operational runbooks.`,
  },
];

export const THINKING_PRESETS: Array<{ id: string; title: string; prompt: string }> = [
  {
    id: "sql-window",
    title: "Subtle SQL Window & Null Semantics",
    prompt: `Given a PostgreSQL table \`ledger_events(account_id, event_ts, amount_cents, status)\` where \`status\` can be 'POSTED', 'PENDING', or 'REVERSED', write a single query returning each account's running settled balance, 7-day rolling velocity excluding reversed pairs, and flag any account whose posted balance ever dropped below zero intraday. Explain every subtle edge case (ties in event_ts, NULLs, reversed events arriving out of order).`,
  },
  {
    id: "algo-dp",
    title: "Optimal Batch Packing with Deadlines",
    prompt: `We have N jobs, each with duration d_i, deadline t_i, and penalty p_i if missed. Prove whether greedy-by-deadline or greedy-by-penalty-density is optimal, construct a minimal counterexample where both fail, and write an exact O(N * sum(d_i)) dynamic programming algorithm in TypeScript.`,
  },
];

export const LONG_CONTEXT_BUNDLE = {
  title: "NovaPay Settlement Engine (Microservice + RFC-042 Spec)",
  prompt: `You are given the complete architecture specification (RFC-042) and three core source modules of the NovaPay Settlement Engine below.
Produce a comprehensive engineering deliverable containing:
1. Cross-document inconsistency audit (places where the code violates RFC-042).
2. A complete TypeScript refactor of \`SettlementCoordinator\` enforcing RFC-042 invariants (idempotency keys, outbox pattern, deterministic rounding in integer cents, and circuit breaker states).
3. A complete Vitest test suite covering happy path, partial settlement, network timeout retry, and clock-skew edge cases.
4. Production rollout & rollback checklist.`,
  documents: `=== DOCUMENT 1: RFC-042 SETTLEMENT INVARIANTS ===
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
};

export const AGENTIC_TOOLS_PRESETS = [
  {
    id: "ai-models-compute",
    title: "Live Web Grounding + Python Quantitative Analysis",
    prompt:
      "Search the web for the current official Gemini API token pricing of Gemini 4 Carbon, Gemini 4 Neon, and Gemini 4 Hydrogen (per 1M input/output tokens), then use Python code execution to compute the monthly cost of a workload running 45,000 requests/day averaging 3,200 input tokens and 650 output tokens across all three models, plus a 70% Hydrogen / 25% Neon / 5% Carbon routed blend. Return the exact structured JSON.",
  },
  {
    id: "cloud-latency-math",
    title: "SLA & Error Budget Verification",
    prompt:
      "Look up standard Google Cloud SLA uptime tiers (99.9%, 99.95%, 99.99%), then use Python code execution to calculate exact monthly and annual allowed downtime in minutes and seconds for each tier, plus the burn rate if an incident lasts 18 minutes in a 30-day month.",
  },
];
