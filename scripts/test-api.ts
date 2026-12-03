import assert from "node:assert/strict";
import dataset from "../data/demo-transactions.json";
import { analyzeTransactions } from "../lib/server/risk-engine";
import { deriveFinancialAnalytics } from "../lib/analytics";
import type { AnalysisResponse, ChatResponse } from "../types/financial";

const base = process.env.API_BASE_URL ?? "http://localhost:3000";
async function post(endpoint: string, body: unknown) {
  const response = await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(120_000) });
  return { response, data: await response.json() };
}
async function main() {
  const invalid = await post("/api/analyze", { transactions: [{ ...dataset.transactions[0], amount: -1 }] });
  assert.equal(invalid.response.status, 400);
  console.log("PASS: invalid input rejected");
  const { response, data } = await post("/api/analyze", dataset);
  if (!response.ok) throw new Error(`Analysis HTTP ${response.status}: ${data.error?.code ?? "unknown"} — ${data.error?.message ?? "Unable to analyze"}`);
  const analysis = data as AnalysisResponse;
  assert.deepEqual(analysis.results.map((result) => result.transactionId), dataset.transactions.map((item) => item.id));
  assert.deepEqual(analysis.results.map((result) => result.riskScore), analyzeTransactions(dataset.transactions).map((result) => result.riskScore));
  for (const result of analysis.results) {
    assert.ok(result.riskScore >= 0 && result.riskScore <= 100);
    assert.ok(result.explanation.includes("AI context:"));
    assert.ok(result.recommendation.length > 0);
  }
  console.log("PASS: live Gemini batch analysis, all IDs and deterministic scores preserved");
  console.log("Actual contextual explanation:", analysis.results.find((result) => result.transactionId === "demo-019")?.explanation);
  console.log(JSON.stringify({ scores: analysis.results.map(({ transactionId, riskScore, riskLevel }) => ({ transactionId, riskScore, riskLevel })), analytics: deriveFinancialAnalytics(dataset.transactions, analysis.results) }, null, 2));
  const chat = await post("/api/chat", {
    message: "Why was demo-019 flagged, and how can I safely check this payment request?",
    history: [{ role: "user", content: "Can you help me understand a payment?" }, { role: "assistant", content: "I can help explain the supplied transaction records." }],
    transactionContext: dataset.transactions,
  });
  if (!chat.response.ok) throw new Error(`Chat HTTP ${chat.response.status}: ${chat.data.error?.code ?? "unknown"} — ${chat.data.error?.message ?? "Unable to chat"}`);
  assert.ok(typeof (chat.data as ChatResponse).reply === "string" && chat.data.reply.length > 0);
  console.log("PASS: live Gemini chat with history and transaction context");
  console.log(chat.data.reply);
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "API test failed.");
  process.exitCode = 1;
});
