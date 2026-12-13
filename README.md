# Gemini 4 Demos (`gemini4-demos`)

Interactive **Next.js (App Router) + TypeScript** showcase built on the official [`@google/genai`](https://www.npmjs.com/package/@google/genai) SDK (`>= 3.8.0`) and the **Interactions API**, highlighting the capabilities of the **Gemini 4** family (`gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-live`, `gemini-4-live-translate`) and comparing them against the previous generation (`gemini-3.5-flash-lite`).

## Models Showcased

| Model | Role | Tier | Context / Max Output | Thinking Levels | Pricing (per 1M tokens) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `gemini-4-carbon` | Frontier reasoning, deep architecture, security audits | Paid Tier | 1M / 64K (1M Long Decode) | `low`, `medium` (default), `high` | \$4.00 in / \$20.00 out |
| `gemini-4-neon` | Balanced frontier intelligence & faster completion | Paid Tier | 1M / 64K (1M Long Decode) | `low`, `medium`, `high` (default), `xhigh` | \$3.00 in / \$15.00 out |
| `gemini-4-hydrogen` | Fast, cost-efficient Gemini 4 workhorse | Free + Paid | 1M / 64K (1M Long Decode) | `low`, `medium`, `high` (default), `xhigh` | \$1.50 in / \$7.50 out |
| `gemini-4-live` | Bidirectional audio/text WebSocket with fast & background reasoning | Free + Paid | 128K / 64K | `MINIMAL`, `LOW`, `MEDIUM`, `HIGH` | Live Audio/Text |
| `gemini-4-live-translate` | Real-time speech-to-speech translation (70+ languages) | Free + Paid | 16K / 32K | N/A | Live Audio |
| `gemini-3.5-flash-lite` | Previous-generation fast baseline for comparison | Free + Paid | 1M / 64K | `minimal` (default), `low`, `medium`, `high` | \$0.10 in / \$0.40 out |

> **Migration note:** `gemini-4-argon` has been deprecated and automatically routes to `gemini-4-carbon`. Legacy `gemini-2.5-*` and `2.0-*` models are excluded in favor of `gemini-3.5-flash-lite` as the active baseline.

## Included Demos

1. **Model Arena**: Run prompts in parallel across Carbon, Neon, Hydrogen, and Gemini 3.5 Flash-Lite with latency bars, thought summaries, token counts, and estimated USD cost.
2. **Thinking Lab**: Sweep a single Gemini 4 model across `low`, `medium`, `high`, and `xhigh` to inspect how reasoning budget affects accuracy and latency.
3. **1M Context & Long Decode**: Combine dense code/RFC bundles plus uploaded PDFs or images (includes a built-in 2-page sample PDF at [`public/samples/rfc-042-novapay-architecture.pdf`](public/samples/rfc-042-novapay-architecture.pdf)) and generate large engineering deliverables.
4. **Agentic Tools + JSON**: Combine `google_search` grounding, `code_execution` Python sandbox, and strict JSON Schema `response_format` in a single interaction turn.
5. **Gemini 4 Live & Live Translate Studio**: Direct browser WebSocket audio streaming (16kHz PCM mic → 24kHz PCM playback) authenticated via short-lived `v1beta` ephemeral tokens (`ai.authTokens.create`).

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Provision a Gemini API key with `gcloud` (or paste from AI Studio)

Ensure `gcloud` is logged in (`gcloud auth login`), then run:

```bash
npm run setup:key -- --project YOUR_PROJECT_ID
```

Optional flags supported by `scripts/setup-api-key.sh`:
- `--create-project` — creates the GCP project if it doesn't exist
- `--billing-account <BILLING_ID>` — links Cloud Billing to unlock Paid Tier models (`carbon`, `neon`)
- `--config <GCLOUD_CONFIG>` — uses a specific named `gcloud` configuration
- `--name <KEY_DISPLAY_NAME>` — customizes the API key display name

The script restricts the key to `generativelanguage.googleapis.com` and writes `GEMINI_API_KEY` into `.env.local` (`chmod 600`, gitignored) without ever printing it to stdout.

To revoke the key later:

```bash
npm run cleanup:key
```

### 3. Run the web showcase

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Run standalone TypeScript CLI examples

```bash
npx tsx examples/01-model-arena.ts
npx tsx examples/02-thinking-levels.ts
npx tsx examples/03-agentic-tools-structured.ts
npx tsx examples/04-long-decode.ts
```

## Billing, Cloud Credits & HTTP `402` (Prepay)

If an API call returns **`402 Your prepayment credits are depleted`** even when your Google Cloud Billing account has active credits (e.g., Google Cloud credits, Google Developer Program, or AI Pro/Ultra credits):

1. Open [Google AI Studio Projects](https://aistudio.google.com/projects) with the Google account that owns your GCP project and click **Import project** if your project is not listed yet.
2. Open [AI Studio Billing](https://aistudio.google.com/billing) for that project:
   - **Switch to Postpay** (if eligible on your account) so usage bills directly to your Cloud Billing account and consumes existing Cloud credits without a wallet top-up; **or**
   - **Add the minimum Prepay balance** (`> $0`, typically `$5` or local equivalent). Eligible Google Cloud credits are consumed **first** before your prepaid wallet balance, **but only while the AI Studio Prepay wallet remains above `$0`**.
3. Once billing is active in AI Studio, existing API keys in `.env.local` work immediately with no regeneration needed.
