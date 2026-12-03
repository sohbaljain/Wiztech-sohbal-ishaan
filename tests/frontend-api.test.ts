import assert from "node:assert/strict";
import { test } from "node:test";
import dataset from "../data/demo-transactions.json";
import { analyzeTransactions, sendChatMessage } from "../lib/api";
import { analyzeTransactions as score } from "../lib/server/risk-engine";
import { getSampleTransactions, SAMPLE_CSV } from "../lib/sampleData";
import { parseTransactionsCsv } from "../lib/csv";

test("frontend shows nested backend errors as readable text", async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ error: { code: "AI_QUOTA_EXCEEDED", message: "Gemini quota reached. Please retry later.", retryable: true } }, { status: 429 });
  try { await assert.rejects(analyzeTransactions(dataset.transactions), { message: "Gemini quota reached. Please retry later.", status: 429 }); }
  finally { globalThis.fetch = previous; }
});
test("frontend chat unwraps context and bounds conversation history", async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const body = JSON.parse(String(options?.body));
    assert.deepEqual(body.transactionContext, dataset.transactions);
    assert.equal(body.history.length, 12);
    assert.equal(body.history[0].content, "turn 8");
    return Response.json({ reply: "Verify independently." });
  };
  try {
    const reply = await sendChatMessage("Why was this flagged?", Array.from({ length: 20 }, (_, index) => ({ role: "user" as const, content: `turn ${index}` })), dataset.transactions.map((transaction) => ({ transaction })));
    assert.equal(reply.reply, "Verify independently.");
  } finally { globalThis.fetch = previous; }
});
test("frontend rejects partial or invented scores rather than silently filling them", async () => {
  const previous = globalThis.fetch;
  try {
    for (const results of [[], [{ ...score(dataset.transactions)[0], riskScore: 999 }], [...score(dataset.transactions).slice(0, -1), { ...score(dataset.transactions)[0] }]]) {
      globalThis.fetch = async () => Response.json({ results });
      await assert.rejects(analyzeTransactions(dataset.transactions), /incomplete or invalid/);
    }
  } finally { globalThis.fetch = previous; }
});
test("frontend and downloaded CSV share the complete tested 20-record demo", () => {
  const demo = getSampleTransactions();
  assert.deepEqual(demo, dataset.transactions);
  const parsed = parseTransactionsCsv(SAMPLE_CSV);
  assert.equal(parsed.rows.length, 20);
  assert.ok(parsed.rows.every((row) => row.errors.length === 0));
  assert.deepEqual(parsed.rows.map((row) => row.transaction?.id), demo.map((transaction) => transaction.id));
});
