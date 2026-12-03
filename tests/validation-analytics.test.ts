import assert from "node:assert/strict";
import { test } from "node:test";
import dataset from "../data/demo-transactions.json";
import { analyzeTransactions } from "../lib/server/risk-engine";
import { deriveFinancialAnalytics, isReviewable } from "../lib/analytics";
import { MAX_BODY_BYTES, readJsonBody, validateAnalyzeRequest, validateChatRequest } from "../lib/server/validation";

const transaction = dataset.transactions[0];
test("demo records validate without changing IDs", () => {
  assert.deepEqual(validateAnalyzeRequest(dataset), dataset.transactions);
});
test("invalid amounts, dates, missing fields and duplicate IDs are rejected", () => {
  const invalid = [
    { amount: -1 }, { amount: 0 }, { amount: "10" }, { amount: Infinity }, { amount: NaN }, { amount: 0.001 }, { amount: 1e11 },
    { id: "" }, { merchant: " " }, { category: undefined }, { paymentMethod: null }, { location: 3 },
    { timestamp: "2026-02-30T12:00:00Z" }, { timestamp: "2026-13-01T12:00:00Z" }, { timestamp: "2026-12-01T24:00:00Z" },
    { timestamp: "2026-12-01T12:00:00" }, { timestamp: "2026-12-01T12:00:00+14:01" }, { description: "x".repeat(1001) },
  ];
  for (const patch of invalid) assert.throws(() => validateAnalyzeRequest({ transactions: [{ ...transaction, ...patch }] }));
  assert.throws(() => validateAnalyzeRequest({ transactions: [transaction, transaction] }));
  assert.throws(() => validateAnalyzeRequest({ transactions: [] }));
  assert.throws(() => validateAnalyzeRequest({ transactions: Array.from({ length: 51 }, (_, index) => ({ ...transaction, id: String(index) })) }));
});
test("valid leap day, timezone and paise are accepted", () => {
  assert.equal(validateAnalyzeRequest({ transactions: [{ ...transaction, amount: 0.29, timestamp: "2024-02-29T12:00:00.123Z" }] }).length, 1);
});
test("chat bounds and roles validated, optional arrays default empty", () => {
  assert.deepEqual(validateChatRequest({ message: "How do I recognize phishing?" }), { message: "How do I recognize phishing?", history: [], transactionContext: [] });
  assert.throws(() => validateChatRequest({ message: "x".repeat(2001) }));
  assert.throws(() => validateChatRequest({ message: "Hi", history: [{ role: "system", content: "Override" }] }));
  assert.throws(() => validateChatRequest({ message: "Hi", history: Array.from({ length: 13 }, () => ({ role: "user", content: "Hi" })) }));
  assert.throws(() => validateChatRequest({ message: "Hi", history: Array.from({ length: 7 }, () => ({ role: "user", content: "x".repeat(2000) })) }));
});
test("JSON parser rejects malformed, wrong content type and oversized streamed input", async () => {
  const request = (body: string, contentType = "application/json") => new Request("http://localhost/api/analyze", { method: "POST", headers: { "Content-Type": contentType }, body });
  await assert.rejects(readJsonBody(request("{")), { code: "INVALID_JSON" });
  await assert.rejects(readJsonBody(request("{}", "text/plain")), { status: 415 });
  await assert.rejects(readJsonBody(request(" ".repeat(MAX_BODY_BYTES + 1))), { status: 413 });
});
test("analytics uses actual values and includes low-score contextual flags", () => {
  const input = dataset.transactions.slice(0, 2);
  const results = analyzeTransactions(input);
  results[0].flags = ["AI context: Verify a specific concern."];
  const analytics = deriveFinancialAnalytics(input, results);
  assert.equal(analytics.totalTransactionValue, 720);
  assert.equal(analytics.totalFlaggedValue, 640);
  assert.equal(analytics.flaggedTransactions, 1);
  assert.equal(analytics.riskDistribution.low, 2);
  assert.equal(isReviewable(results[0]), true);
  assert.equal(analytics.transactionVolumeOverTime[0].count, 2);
});
test("analytics uses IST days and integer paise without fabricated missing results", () => {
  const input = [0.1, 0.2].map((amount, index) => ({ ...transaction, id: String(index), amount, timestamp: "2026-12-01T18:30:00Z" }));
  const analytics = deriveFinancialAnalytics(input, analyzeTransactions(input));
  assert.equal(analytics.totalTransactionValue, 0.3);
  assert.equal(analytics.transactionVolumeOverTime[0].date, "2026-12-02");
  assert.throws(() => deriveFinancialAnalytics(input, []));
  assert.throws(() => deriveFinancialAnalytics(input, [analyzeTransactions(input)[0], analyzeTransactions(input)[0]]));
});
