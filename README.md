# FinGuard — integrated app

Next.js App Router + TypeScript + server-side Gemini REST. The frontend from `origin/frontend` and functional backend run together in this app. Provides transaction monitoring, deterministic risk scoring, contextual AI analysis, reviewable alerts, financial analytics and a safety chatbot. There is no external database, authentication or banking integration. The backend processes each request in memory; the frontend retains transactions, results and review status in browser `sessionStorage` across refreshes in the same tab.

Open `/` for the landing page or `/dashboard`, `/transactions`, `/analysis`, `/alerts` and `/assistant` for the app. Mocks are off by default. The shared 20-record fictional sample and downloadable CSV use the backend's tested dataset. API responses power the dashboard through `lib/api.ts` and `context/FinanceContext.tsx`.

The final demo refinement adds a persistent dark/light switch, compact rule contribution bars, distinct AI context, expandable original analysis, compact alerts and a priority-review panel. Fraud Pattern Trace connects actual session records using the existing engine's merchant normalization, duplicate tolerance/window and rapid-payment window. It shows existing scores and the displayed records' combined transaction value, never a claimed loss. Select a node to inspect its analysis, or use “Ask FinGuard about this” to carry its ID and current analysis through shared session state into the existing assistant. The question is prefilled for the user to submit; tracing makes no AI calls and changes no scores.

## Run

Requires Node.js 22+.

```sh
npm ci
cp .env.example .env.local
# Add your Gemini key to .env.local, never to a NEXT_PUBLIC_ variable.
npm run gemini:models
npm run dev
```

Do not overwrite an existing `.env.local`. `GEMINI_API_KEY` is read only on the server. `GEMINI_MODEL` can select an available Flash text model. The development key was verified with `gemini-3.5-flash-lite`; `gemini-3.8-flash` was advertised but returned HTTP 503 during verification. Leaving the model blank discovers advertised models and prefers stable numbered Flash models, caching discovery for ten minutes. Discovery is a metadata request; each analysis still makes exactly **one generation request**. Availability and quotas can change. Model discovery never silently retries generation with another model.

```sh
npm run typecheck
npm test
npm run build
npm start
```

## API and frontend handoff

Use the exact `Transaction`, `TransactionAnalysis` and `AnalysisResponse` exports in `types/financial.ts`. Amounts are INR. Each transaction has `id`, `amount`, `timestamp`, `merchant`, `category`, `paymentMethod`, `location` and optional `description`. Each result has `transactionId`, `riskScore`, `riskLevel`, `flags`, `explanation`, `recommendation`. Results preserve the submitted order and IDs.

**POST /api/analyze** accepts `{ "transactions": Transaction[] }` and returns `{ "results": TransactionAnalysis[] }`. Submit 1–50 records, including earlier records needed for comparisons. Transactions are sorted internally; only strictly earlier timestamps count as history. Simultaneous records never count as history for one another. Empty batches, duplicate IDs, nonpositive/nonfinite amounts, more than two decimal places, missing required fields and impossible timestamps are rejected. Maximum amount is ₹10,000,000,000. Timestamps require ISO date/time with seconds and `Z` or an explicit offset, e.g. `2026-12-03T10:00:00+05:30`. Request bodies are limited to 128 KiB.

```sh
curl --fail-with-body -sS http://localhost:3000/api/analyze \
  -H 'Content-Type: application/json' \
  --data-binary @data/demo-transactions.json
```

**POST /api/chat** accepts `{ "message": string, "history": { "role": "user" | "assistant", "content": string }[], "transactionContext": Transaction[] }` and returns `{ "reply": string }`. History/context default to empty arrays. Message: 2,000 characters; history: 12 messages, 2,000 characters each and 12,000 combined; context: 50 records with the same validation as analysis. Context consists of actual transaction records. The server recomputes rule findings from that context and ignores browser-supplied scores. Include the full analyzed batch when asking about scores: a subset can have a different historical baseline. Gemini receives real conversation history and the latest validated context.

```sh
curl --fail-with-body -sS http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  --data-binary '{"message":"How can I safely verify an unexpected UPI payment request?","history":[],"transactionContext":[]}'
```

Run `npm run test:api` against the running server for a real 20-record analysis followed by a contextual chat. It checks input rejection, matching IDs, unchanged scores and nonempty AI responses, and prints actual scores/analytics. Set `API_BASE_URL=http://localhost:3001` to test another server. It consumes real Gemini quota and fails explicitly when AI fails. Unit tests use controlled provider responses and do not need a key.

`npm run gemini:probe` tests a tiny structured generation with **every advertised Flash text model**, three at a time, and reports working models and HTTP failures. It consumes real quota, never prints credentials, and does not change the selected model.

Frontend integration in the same Next.js app:

```ts
import { deriveFinancialAnalytics, isReviewable } from "@/lib/analytics";
import type { AnalysisResponse, Transaction } from "@/types/financial";

async function review(transactions: Transaction[]) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transactions }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error.message);
  const { results } = payload as AnalysisResponse;
  const alerts = results.filter(isReviewable);
  const analytics = deriveFinancialAnalytics(transactions, results);
  return { results, alerts, analytics };
}
```

The pure analytics utility is safe to import in a client component; do not import `lib/server/gemini.ts`, `fraud-analysis.ts` or `chat.ts` into the browser. Frontend pages and API routes run in the same app, so no CORS configuration is needed. Direct cross-origin browser access is not configured. The chat API client unwraps the frontend's `{ transaction, analysis? }[]` convenience type into raw transaction records; the server recomputes findings from that history.

Alert criteria: `riskLevel !== "low" || flags.length > 0`. This keeps moderate transactions and evidence-supported AI concerns visible even at a low numerical score. Show severity and explanation, with review/verification actions. The backend never blocks payments or freezes accounts.

Errors always use `{ "error": { "code": string, "message": string, "retryable": boolean } }`. Validation: 400; oversized body: 413; incorrect content type: 415; AI content blocked: 422; quota: 429 with `Retry-After: 60`; key/access/model configuration: 503; network/provider/malformed/incomplete output: 502; timeout: 504. Unexpected server errors return a generic 500. Offer retry when `retryable` is true; never display fabricated success. Upstream calls have a 45-second timeout; route duration permits discovery plus generation. A hosting platform may impose a shorter duration.

## Scoring explained to judges

These are illustrative heuristic points, **not statistically calibrated fraud probabilities**. Each rule contributes at most once per transaction. Scores are clamped to 0–100. Labels: 0–29 low, 30–59 moderate, 60–79 high, 80–100 critical.

| Rule | Points | Exact trigger |
| --- | ---: | --- |
| Large amount | 25 | At least 5 earlier records, amount ≥₹5,000 and strictly greater than 3× their median |
| Overnight | 10 | 00:00 inclusive to 05:00 exclusive, IST |
| Rapid payments | 20 | At least 2 earlier payments within the preceding 5 minutes |
| Duplicate | 25 | Same normalized merchant, within 10 minutes, amount within 1% of earlier amount or ₹1, whichever is larger |
| New recipient + large amount | 15 | Large-amount rule applies and merchant is absent from earlier records |
| Unusual location | 15 | At least 5 earlier records, ≥60% share one location, current location absent from history |
| Suspicious description | 20 | Payment pressure, KYC/account-block threats, credential requests, prize/reward requests or refund/pay-to-receive language |

Duplicate and rapid-payment points are mutually exclusive for a transaction, preventing the same repeated payment from being charged twice. The new-recipient bonus is an explicit compound rule from the brief; a new recipient alone earns no points. Merchant is the only supplied recipient identifier, so matching uses normalized merchant text rather than bank identity. Sparse history disables behavioral rules. No device, account ownership or actual travel evidence is available. Scores measure review signals and never establish fraud.

The 20 fictional demo transactions include 12 ordinary historical payments, an unusual large/new-location payment, a three-payment burst, a duplicate, and two suspicious overnight payments. Deterministic scores for demo-013/016/018/019/020 are 55/20/25/70/95. The remaining records score 0. The intentionally low-scoring burst/duplicate still generate reviewable flags.

## How the AI works

The server validates records, orders them, computes fixed scores, then sends one batch of records and rule findings to Gemini. A JSON response schema requests only transaction ID, contextual flags, explanation and recommendation. The server validates every field and requires exactly one known, unique ID per record. Extra score fields, missing records, unknown IDs and malformed output fail the request. AI findings are prefixed `AI context:`; explanations and recommendations retain separate rule/AI labels. The merge preserves all numerical scores and levels.

System instructions treat descriptions and record strings as untrusted data, require evidence and uncertainty, forbid invented transaction details and confirmed-fraud claims, and require safe independent verification. Chat additionally refuses fraud, laundering and control-bypass assistance and never asks for banking credentials. Gemini wording can vary and must be assessed against the supplied evidence; schema validation verifies structure/IDs, not the factual truth of every generated sentence. All actual scores and analytics remain deterministic.

## Backend file map

| File | Responsibility |
| --- | --- |
| `app/api/analyze/route.ts` | Validated POST analysis handler; consistent success/error responses |
| `app/api/chat/route.ts` | Validated POST chat handler |
| `types/financial.ts` | Exact shared contract plus chat/error/analytics types |
| `lib/server/validation.ts` | Bounded JSON parsing, transaction/calendar/amount validation, chat limits |
| `lib/server/risk-engine.ts` | Independently testable pure scoring, chronological handling, risk labels |
| `lib/server/gemini.ts` | Server-only key/model access, model discovery, REST transport, timeout/error handling |
| `lib/server/fraud-analysis.ts` | One batched structured AI request, strict result validation, score-preserving merge |
| `lib/server/chat.ts` | Contextual safety chat, conversation mapping and deterministic context findings |
| `lib/server/errors.ts` | Typed errors and safe, uncached JSON responses |
| `lib/analytics.ts` | Pure actual-input analytics and alert helper; integer-paise totals, IST daily volume |
| `data/demo-transactions.json` | 20 fictional records; no banking credentials |
| `scripts/gemini-models.ts` | Inspect Flash models advertised for your server key |
| `scripts/probe-gemini-models.ts` | Test structured generation with every advertised Flash text model |
| `scripts/test-api.ts` | Live endpoint smoke test before frontend integration |
| `tests/*.test.ts` | Rules/boundaries, validation, analytics, AI merge and upstream error tests |
| `.env.example`, `.gitignore` | Server configuration template and protection for `.env.local` |
| `package.json`, `package-lock.json`, `tsconfig.json`, `next-env.d.ts`, `next.config.ts` | Reproducible Next.js/TypeScript build and commands |
| `AGENTS.md` | Next.js-generated development guidance |

Analytics provides total transaction count/value, flagged count/value, high+critical count, risk distribution, IST daily count/value and spending count/value by category. It requires a complete one-to-one transaction/result match, avoiding fabricated totals when analyses are missing.

Official references used: [Next.js route handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route), [Gemini generation REST](https://aistudio.google.com/api-reference/generate-content/generate-content), [structured outputs](https://aistudio.google.com/docs/structured-output), [model discovery](https://aistudio.google.com/api-reference/models/list-models).
