import assert from "node:assert/strict";
import { test } from "node:test";
import dataset from "../data/demo-transactions.json";
import { analyzeTransactions } from "../lib/server/risk-engine";
import { buildPatternTrace, presentAnalysis, transactionRelationship } from "../lib/analysis-presentation";

test("visual breakdown uses actual backend contributions, excluding AI flag numbers", () => {
  const results = analyzeTransactions(dataset.transactions);
  const result = { ...results[19], flags: [...results[19].flags, "AI context: Review two payments of ₹45000 (+99)."], explanation: results[19].explanation + "\nAI context: Two records deserve independent verification." };
  const presented = presentAnalysis(result);
  assert.deepEqual(presented.contributions.map((factor) => factor.points), [25, 10, 25, 15, 20]);
  assert.equal(presented.ruleTotal, result.riskScore);
  assert.equal(presented.summary, "Two records deserve independent verification.");
  assert.equal(presented.aiFlags.length, 1);
  assert.equal(result.riskScore, 95);
});
test("presentation preserves score cap and does not rescale original points", () => {
  const result = { ...analyzeTransactions(dataset.transactions)[19], riskScore: 100, flags: ["Rule: A (+80).", "Rule: B (+25)."] };
  assert.equal(presentAnalysis(result).ruleTotal, 105);
  assert.equal(result.riskScore, 100);
});
test("trace connects actual repeated payments and sums displayed values without changing records", () => {
  const original = structuredClone(dataset.transactions);
  const trace = buildPatternTrace(original[19], original)!;
  assert.deepEqual(trace.nodes.map((transaction) => transaction.id), ["demo-019", "demo-020"]);
  assert.equal(trace.combinedValue, 90000);
  assert.ok(transactionRelationship(original[18], original[19]).includes("2 minutes apart"));
  assert.ok(transactionRelationship(original[18], original[19]).includes("Different recorded locations; verify the records"));
  assert.deepEqual(original, dataset.transactions);
});
test("different locations alone do not create a relationship", () => {
  assert.equal(buildPatternTrace(dataset.transactions[0], [{ ...dataset.transactions[0] }, { ...dataset.transactions[1], merchant: "Unrelated", timestamp: "2026-12-08T12:00:00Z", location: "Mumbai" }]), null);
});
test("duplicate relation reuses the window and earlier-amount tolerance", () => {
  const first = { ...dataset.transactions[0], amount: 1000 };
  const second = { ...first, id: "near", amount: 1009, merchant: " FICTIONAL   GREEN BASKET ", timestamp: "2026-12-01T09:09:00+05:30" };
  assert.ok(transactionRelationship(first, second).some((reason) => reason.includes("tolerance")));
  assert.ok(!transactionRelationship(first, { ...second, timestamp: "2026-12-01T09:11:00+05:30" }).some((reason) => reason.includes("tolerance")));
});
test("rapid trace shows actual nearby records without assigning risk points", () => {
  const trace = buildPatternTrace(dataset.transactions[15], dataset.transactions)!;
  assert.ok(trace.nodes.some((transaction) => transaction.id === "demo-014"));
  assert.ok(trace.nodes.some((transaction) => transaction.id === "demo-015"));
  assert.ok(trace.nodes.every((transaction) => !Object.hasOwn(transaction, "riskScore")));
});
