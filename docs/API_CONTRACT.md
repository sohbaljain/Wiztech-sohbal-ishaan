# FinGuard — Frontend ↔ Backend Integration Contract

This is the contract the frontend uses now. Talk to the frontend developer before you change any shape, field name or threshold here.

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
- Returns **one result per transaction**. Results with an unknown `transactionId` are ignored.
- Scores are clamped to 0–100. If `riskLevel` is missing or invalid, it is derived from the score using the table above.
- Every `moderate`, `high` or `critical` result becomes an alert. The alert reason is `flags` joined with " · ", or `explanation` if there are no flags.
- If the request fails, the frontend shows an error with a retry button. It **never** invents results.

## 2. `POST /api/chat`: Gemini financial safety assistant

**Request**
```ts
{
  message: string;                              // user's new message (≤ 1000 chars)
  history: { role: "user" | "assistant"; content: string }[];  // earlier turns, oldest first; excludes `message`
  transactionContext: {
    transaction: Transaction;
    analysis?: TransactionAnalysis;
  }[];                                          // up to 15 analysed fictional demo transactions, flagged ones first; may be []
}
```

**Response 200**
```json
{ "reply": "Assistant response" }
```

- `reply` is plain text. The UI renders line breaks, `- ` bullet lines and `**bold**`. It does not render HTML or other markdown.
- The system prompt should keep Gemini to general financial safety guidance: no guaranteed fraud verdicts and no investment advice. It must also never ask for passwords, PINs, OTPs or account numbers.

## Errors (both endpoints)

Return a non-2xx status with a JSON body:
```json
{ "error": "Human-readable message shown to the user" }
```
The frontend shows `error` (or `message`) directly. Requests time out on the client after **60 seconds**.

## Quick test

```bash
curl -X POST http://localhost:3000/api/analyze -H "Content-Type: application/json" \
  -d '{"transactions":[{"id":"DEMO-001","amount":49999,"timestamp":"2026-11-29T02:47:00Z","merchant":"QuickRewards Pvt Ltd","category":"Transfer","paymentMethod":"UPI","location":"Unknown","description":"Collect request: claim your cashback prize"}]}'

curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d '{"message":"How can I identify a suspicious UPI request?","history":[],"transactionContext":[]}'
```
