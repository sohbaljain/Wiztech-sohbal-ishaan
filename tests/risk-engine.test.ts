import assert from "node:assert/strict";
import { test } from "node:test";
import dataset from "../data/demo-transactions.json";
import type { Transaction } from "../types/financial";
import { analyzeTransaction, analyzeTransactions, classifyRisk } from "../lib/server/risk-engine";

const ordinary: Transaction = { id: "test", amount: 250, timestamp: "2026-12-06T12:00:00+05:30", merchant: "Fictional Lunch Box", category: "Food", paymentMethod: "UPI", location: "Pune" };
const history = dataset.transactions.slice(0, 12);

test("ordinary demonstration history remains low with no flags", () => {
  assert.ok(analyzeTransactions(history).every((result) => result.riskScore === 0 && result.flags.length === 0));
});
test("demo demonstrates large, rapid, duplicate, high and critical concerns", () => {
  const results = analyzeTransactions(dataset.transactions);
  assert.equal(results[12].riskScore, 55);
  assert.equal(results[15].riskScore, 20);
  assert.equal(results[17].riskScore, 25);
  assert.equal(results[18].riskScore, 70);
  assert.equal(results[19].riskScore, 95);
});
test("scores clamp at 100 when independent rules exceed 100", () => {
  const prior = [...history, { ...ordinary, id: "earlier", amount: 45000, timestamp: "2026-12-06T02:00:00+05:30", merchant: "New Desk", location: "Pune" }];
  // Rapid burst + large + new recipient + unusual location + late night + language = 105.
  prior.push({ ...ordinary, id: "earlier-2", timestamp: "2026-12-06T02:01:00+05:30" });
  const result = analyzeTransaction({ ...ordinary, amount: 45000, timestamp: "2026-12-06T02:02:00+05:30", merchant: "Other New Desk", location: "Mumbai", description: "Urgent pay now" }, prior);
  assert.equal(result.riskScore, 100);
});
test("history is strictly earlier, never future or simultaneous", () => {
  const current = { ...ordinary, amount: 50000, merchant: "New" };
  const later = history.map((item, index) => ({ ...item, id: `future-${index}`, timestamp: current.timestamp }));
  assert.equal(analyzeTransaction(current, later).riskScore, 0);
  assert.equal(analyzeTransaction(current, history).riskScore, 40);
});
test("minimum five historical records before behavioral comparisons", () => {
  assert.equal(analyzeTransaction({ ...ordinary, amount: 50000, merchant: "New", location: "New City" }, history.slice(0, 4)).riskScore, 0);
});
test("new recipients alone are not penalized", () => {
  assert.equal(analyzeTransaction({ ...ordinary, merchant: "New" }, history).riskScore, 0);
});
test("median resists a single extreme earlier amount", () => {
  const baseline = [...history, { ...ordinary, id: "outlier", amount: 1_000_000, timestamp: "2026-12-05T12:00:00+05:30" }];
  assert.equal(analyzeTransaction({ ...ordinary, amount: 10000 }, baseline).riskScore, 25);
});
test("IST midnight boundary is independent of the timestamp timezone", () => {
  for (const [timestamp, expected] of [["2026-12-05T18:29:59Z", 0], ["2026-12-05T18:30:00Z", 10], ["2026-12-05T23:29:59Z", 10], ["2026-12-05T23:30:00Z", 0]] as const) {
    assert.equal(analyzeTransaction({ ...ordinary, timestamp }, []).riskScore, expected);
  }
});
test("near duplicate replaces velocity penalty for the same event", () => {
  const current = { ...ordinary, timestamp: "2026-12-06T12:03:00+05:30", amount: 250.50 };
  const prior = [0, 1, 2].map((minute) => ({ ...ordinary, id: `prior-${minute}`, timestamp: `2026-12-06T12:0${minute}:00+05:30` }));
  const result = analyzeTransaction(current, prior);
  assert.equal(result.riskScore, 25);
  assert.equal(result.flags.length, 1);
});
test("a repeated recipient outside duplicate window is ordinary", () => {
  assert.equal(analyzeTransaction(ordinary, history).riskScore, 0);
});
test("location rule requires a dominant historical location", () => {
  const distributed = history.slice(0, 5).map((item, index) => ({ ...item, location: `City ${index}` }));
  assert.equal(analyzeTransaction({ ...ordinary, location: "New City" }, distributed).riskScore, 0);
});
test("shuffling preserves numerical scores, IDs, and input immutability", () => {
  const original = structuredClone(dataset.transactions);
  const reversed = [...original].reverse();
  const expected = new Map(analyzeTransactions(original).map((result) => [result.transactionId, result.riskScore]));
  const results = analyzeTransactions(reversed);
  assert.deepEqual(results.map((result) => result.transactionId), reversed.map((item) => item.id));
  results.forEach((result) => assert.equal(result.riskScore, expected.get(result.transactionId)));
  assert.deepEqual(original, dataset.transactions);
});
test("classification includes all specified boundaries", () => {
  assert.deepEqual([0, 29, 30, 59, 60, 79, 80, 100].map(classifyRisk), ["low", "low", "moderate", "moderate", "high", "high", "critical", "critical"]);
});
