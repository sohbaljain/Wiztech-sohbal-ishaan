# FinGuard — Frontend ↔ Backend Integration Contract

This is the integrated frontend/backend contract. Both endpoints run in the same Next.js app; the browser uses same-origin `/api/*` calls. Gemini credentials remain server-side.

## File locations (frontend)

| Purpose | File |
|---|---|
| Shared TypeScript types (source of truth) | `types/financial.ts` |
| API client (the only place that calls the backend) | `lib/api.ts` |
| Mock mode switch + API base URL | `lib/config.ts` |
| Mock results (dev only, never used when mock mode is off) | `lib/mock.ts` |
| Fictional sample dataset + sample CSV | `lib/sampleData.ts` |
| Shared state (transactions, results, alerts, review status) | `context/FinanceContext.tsx` |

## Configuration

Set these in `.env.local`. See `.env.example`.

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `""` (same origin) | Leave empty if the backend is Next.js route handlers in this app (`app/api/analyze/route.ts`, `app/api/chat/route.ts`). Set it to e.g. `http://localhost:5000` if the backend runs separately. **That server must then allow CORS** from the frontend origin for `POST` with `Content-Type: application/json`. |
| `NEXT_PUBLIC_USE_MOCK` | `false` | `true` returns labelled `[MOCK]` placeholder results without calling the backend. **Must be off for the live demo.** |

The Gemini API key stays on the backend only, e.g. as `GEMINI_API_KEY` without the `NEXT_PUBLIC_` prefix. The frontend never calls Gemini.

## Transaction

```ts
interface Transaction {
  id: string;            // e.g. "TXN-LZ3K9A-4F2Q" or "DEMO-001"
  amount: number;        // INR, > 0
  timestamp: string;     // ISO 8601, e.g. "2026-12-01T03:15:00.000Z"
  merchant: string;
  category: string;      // Shopping | Food & dining | Groceries | Travel | Utilities | Entertainment | Transfer | Investment | Healthcare | Education | Other (CSV imports may contain free text)
  paymentMethod: string; // "UPI" | "Card" | "Bank transfer" | "Other" (CSV may contain free text)
  location: string;      // e.g. "Bengaluru, KA", "Online", "Unknown", "Overseas"
  description?: string;
}
```

## 1. `POST /api/analyze`: pattern detection, risk scoring, Gemini explanations

**Request**
```json
{ "transactions": [ /* Transaction[] — all transactions in the session */ ] }
```

**Response 200**
```ts
interface AnalysisResponse {
  results: TransactionAnalysis[];
}
interface TransactionAnalysis {
  transactionId: string;   // MUST equal the Transaction.id it scores
  riskScore: number;       // integer 0–100
  riskLevel: "low" | "moderate" | "high" | "critical";
  flags: string[];         // short human-readable patterns, e.g. "Unusual hour (02:47)"
  explanation: string;     // AI explanation, plain text (no HTML)
  recommendation: string;  // recommended action, plain text
}
```

**Risk thresholds** (please use these so the score and the level agree):

| Score | Level |
|---|---|
| 0–29 | `low` |
| 30–59 | `moderate` |
| 60–79 | `high` |
| 80–100 | `critical` |

How the frontend handles the response:
- Requires **exactly one result per transaction**. Unknown, missing or duplicate IDs cause a visible error.
- Scores must be integers in 0–100 with the matching risk level. Invalid results cause an error; the client never invents or rewrites scores.
- Every `moderate`, `high` or `critical` result, plus any low-risk result with rule/AI flags, becomes a reviewable alert. The alert reason is `flags` joined with " · ", or `explanation` if there are no flags.
- If the request fails, the frontend shows an error with a retry button. It **never** invents results.

## 2. `POST /api/chat`: Gemini financial safety assistant

**Request**
```ts
{
  message: string;                              // user's new message (≤ 1000 chars)
  history: { role: "user" | "assistant"; content: string }[];  // earlier turns, oldest first; excludes `message`
  transactionContext: Transaction[];             // up to 50 records, including ordinary history; may be []
}
```

**Response 200**
```json
{ "reply": "Assistant response" }
```

- `reply` is plain text. The UI renders line breaks, `- ` bullet lines and `**bold**`. It does not render HTML or other markdown.
- The system prompt keeps Gemini to general financial safety guidance: no guaranteed fraud verdicts and no investment advice. It must also never ask for passwords, PINs, OTPs or account numbers.

The frontend helper accepts `{ transaction, analysis? }[]` for convenience, then sends only the raw `Transaction[]` to the endpoint. The backend recomputes scores rather than trusting client-supplied analyses. The assistant sends the full available dataset, not only flagged records, so historical comparisons remain consistent. History is limited to the latest 12 messages and 12,000 combined characters.

## Errors (both endpoints)

Return a non-2xx status with a JSON body:
```json
{ "error": { "code": "AI_TIMEOUT", "message": "Gemini timed out. Please retry.", "retryable": true } }
```
The client displays `error.message` and also supports legacy string errors. Client requests time out after **120 seconds**; each upstream Gemini request has a **45-second** timeout. Configuration/access/model errors are 503, quota is 429, network/provider/invalid output is 502, timeout is 504, and validation is 400. See README.md for all error codes and limits.

## Quick test

```bash
curl -X POST http://localhost:3000/api/analyze -H "Content-Type: application/json" \
  -d '{"transactions":[{"id":"DEMO-001","amount":49999,"timestamp":"2026-11-29T02:47:00Z","merchant":"QuickRewards Pvt Ltd","category":"Transfer","paymentMethod":"UPI","location":"Unknown","description":"Collect request: claim your cashback prize"}]}'

curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d '{"message":"How can I identify a suspicious UPI request?","history":[],"transactionContext":[]}'
```
