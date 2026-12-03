import assert from "node:assert/strict";
import { test } from "node:test";
import dataset from "../data/demo-transactions.json";
import { POST as analyzePost } from "../app/api/analyze/route";
import { POST as chatPost } from "../app/api/chat/route";
import { analyzeTransactions } from "../lib/server/risk-engine";
import { analyzeFraud, validateContextualFindings } from "../lib/server/fraud-analysis";
import { listFlashModels, resolveGeminiModel } from "../lib/server/gemini";
import { ApiError } from "../lib/server/errors";

const request = (body: unknown) => new Request("http://localhost/api/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const finding = (id: string) => ({ transactionId: id, contextualFlags: [], explanation: "Only the supplied record was considered; evidence is limited.", recommendation: "Verify the payment independently." });
const providerResponse = (value: unknown) => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(value) }] } }] });

async function withProvider(fetcher: typeof fetch, run: () => Promise<void>, key = "test-key-placeholder") {
  const oldFetch = globalThis.fetch, oldKey = process.env.GEMINI_API_KEY, oldModel = process.env.GEMINI_MODEL;
  globalThis.fetch = fetcher;
  process.env.GEMINI_API_KEY = key;
  process.env.GEMINI_MODEL = "gemini-3.8-flash";
  try { await run(); }
  finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel;
  }
}

test("batch analysis makes one generation call, matches reordered IDs and preserves scores", async () => {
  let calls = 0;
  const input = [...dataset.transactions].reverse();
  await withProvider(async (url, init) => {
    calls++;
    assert.equal(String(url).includes("test-key-placeholder"), false);
    assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "test-key-placeholder");
    const body = JSON.parse(String(init?.body));
    assert.ok(body.systemInstruction.parts[0].text.includes("untrusted data"));
    assert.equal(body.generationConfig.responseMimeType, "application/json");
    const payload = JSON.parse(body.contents[0].parts[0].text);
    assert.equal(payload.transactions.length, input.length);
    return providerResponse({ results: dataset.transactions.map((item) => ({ ...finding(item.id), contextualFlags: item.id === "demo-001" ? ["Verify the supplied description through a trusted channel."] : [] })) });
  }, async () => {
    const response = await analyzePost(request({ transactions: input }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const body = await response.json();
    assert.deepEqual(body.results.map((row: { transactionId: string }) => row.transactionId), input.map((item) => item.id));
    assert.deepEqual(body.results.map((row: { riskScore: number }) => row.riskScore), analyzeTransactions(input).map((row) => row.riskScore));
    assert.ok(body.results.at(-1).flags[0].startsWith("AI context: "));
  });
  assert.equal(calls, 1);
});

test("invalid transactions never call Gemini", async () => {
  let calls = 0;
  await withProvider(async () => { calls++; return providerResponse({}); }, async () => {
    const response = await analyzePost(request({ transactions: [{ ...dataset.transactions[0], amount: -10 }] }));
    assert.equal(response.status, 400);
  });
  assert.equal(calls, 0);
});

test("missing key returns explicit configuration error, never mock success", async () => {
  await withProvider(async () => { throw new Error("must not call"); }, async () => {
    const response = await analyzePost(request({ transactions: [dataset.transactions[0]] }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, "AI_NOT_CONFIGURED");
  }, "");
});

for (const [providerStatus, expectedStatus, code] of [[429, 429, "AI_QUOTA_EXCEEDED"], [403, 503, "AI_ACCESS_DENIED"], [404, 503, "AI_MODEL_UNAVAILABLE"], [500, 502, "AI_UNAVAILABLE"], [400, 502, "AI_REQUEST_REJECTED"]] as const) {
  test(`provider HTTP ${providerStatus} becomes safe ${code} response`, async () => {
    await withProvider(async () => new Response("sensitive upstream details", { status: providerStatus }), async () => {
      const response = await analyzePost(request({ transactions: [dataset.transactions[0]] }));
      assert.equal(response.status, expectedStatus);
      const body = await response.text();
      assert.equal(JSON.parse(body).error.code, code);
      assert.ok(!body.includes("sensitive upstream details") && !body.includes("test-key-placeholder"));
      if (providerStatus === 429) assert.equal(response.headers.get("retry-after"), "60");
    });
  });
}

for (const [failure, code, status] of [[new DOMException("timed out", "TimeoutError"), "AI_TIMEOUT", 504], [new TypeError("network error with sensitive details"), "AI_NETWORK_ERROR", 502]] as const) {
  test(`provider failure ${code} returns retryable error`, async () => {
    await withProvider(async () => { throw failure; }, async () => {
      const response = await chatPost(request({ message: "How do I check a payment?" }));
      assert.equal(response.status, status);
      const body = await response.json();
      assert.equal(body.error.code, code);
      assert.equal(body.error.retryable, true);
    });
  });
}

test("malformed, incomplete, blocked and non-JSON provider output are errors", async () => {
  const responses = [
    () => new Response("not JSON"),
    () => Response.json({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "partial" }] } }] }),
    () => Response.json({ promptFeedback: { blockReason: "SAFETY" } }),
    () => providerResponse({ results: [] }),
    () => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "{" }] } }] }),
  ];
  for (const response of responses) {
    await withProvider(async () => response(), async () => {
      const result = await analyzePost(request({ transactions: [dataset.transactions[0]] }));
      assert.ok(result.status >= 400);
      assert.equal((await result.json()).results, undefined);
    });
  }
});

test("AI ID validation rejects missing, unknown, duplicate and injected score fields", () => {
  for (const results of [[], [finding("unknown")], [finding("a"), finding("a")], [{ ...finding("a"), riskScore: 100 }]]) {
    assert.throws(() => validateContextualFindings({ results }, ["a"]), { code: "AI_INVALID_RESPONSE" });
  }
});

test("fraud pipeline propagates AI failure instead of returning heuristic-only success", async () => {
  await assert.rejects(analyzeFraud(dataset.transactions, async () => { throw new ApiError("AI_TIMEOUT", "Timed out", 504, true); }), { code: "AI_TIMEOUT" });
});

test("chat forwards history and actual context, with system safety boundaries", async () => {
  await withProvider(async (_url, init) => {
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.contents[1].role, "model");
    const context = JSON.parse(payload.contents.at(-1).parts[0].text);
    assert.equal(context.transactionContext.length, 20);
    assert.equal(context.ruleFindings[18].riskScore, 70);
    assert.ok(payload.systemInstruction.parts[0].text.includes("Never ask for OTPs"));
    assert.ok(payload.systemInstruction.parts[0].text.includes("Refuse requests to commit fraud"));
    return providerResponse({ reply: "Verify demo-019 independently and contact your bank if unauthorized." });
  }, async () => {
    const response = await chatPost(request({ message: "Why was demo-019 flagged?", history: [{ role: "user", content: "Hi" }, { role: "assistant", content: "How can I help?" }], transactionContext: dataset.transactions }));
    assert.equal(response.status, 200);
    assert.ok((await response.json()).reply.includes("demo-019"));
  });
});

test("malformed chat reply is not accepted", async () => {
  await withProvider(async () => providerResponse({ reply: "" }), async () => {
    assert.equal((await chatPost(request({ message: "Hi" }))).status, 502);
  });
});

test("model discovery handles pagination and prefers stable numbered Flash text models", async () => {
  const oldModel = process.env.GEMINI_MODEL, oldKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "discovery-test-key"; delete process.env.GEMINI_MODEL;
  const fake: typeof fetch = async (url) => Response.json(String(url).includes("pageToken") ? { models: [
    { name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] },
    { name: "models/gemini-3.8-flash-tts", supportedGenerationMethods: ["generateContent"] },
  ] } : { models: [
    { name: "models/gemini-3-flash-preview", supportedGenerationMethods: ["generateContent"] },
    { name: "models/gemini-omni-1.2-flash", supportedGenerationMethods: ["generateContent"] },
    { name: "models/gemini-2.5-flash", supportedGenerationMethods: ["generateContent"] },
  ], nextPageToken: "next" });
  try {
    assert.equal((await listFlashModels(fake))[0], "gemini-3.8-flash");
    assert.equal(await resolveGeminiModel(fake), "gemini-3.8-flash");
  } finally {
    if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});
