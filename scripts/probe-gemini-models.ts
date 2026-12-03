import { loadEnvConfig } from "@next/env";
import { listFlashModels } from "../lib/server/gemini";
import { ApiError } from "../lib/server/errors";

loadEnvConfig(process.cwd());
async function main() {
  const models = await listFlashModels();
  console.log(`Testing structured generation across ${models.length} advertised Flash text models (3 concurrent).`);
  const queue = [...models];
  const working: string[] = [];
  async function worker() {
    while (queue.length) {
      const model = queue.shift()!;
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(45_000),
          headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY!.trim() },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: 'Reply with {"reply":"ready"}.' }] }], generationConfig: {
            maxOutputTokens: 1024, responseMimeType: "application/json",
            responseJsonSchema: { type: "object", properties: { reply: { type: "string" } }, required: ["reply"] },
          } }),
        });
        if (!response.ok) { await response.body?.cancel(); console.log(`${model}: HTTP ${response.status}`); continue; }
        const data = await response.json();
        const candidate = data.candidates?.[0];
        const text = candidate?.content?.parts?.filter((part: { thought?: boolean; text?: string }) => !part.thought && part.text).map((part: { text: string }) => part.text).join("");
        let valid = false;
        try { valid = candidate?.finishReason === "STOP" && typeof JSON.parse(text).reply === "string"; } catch { /* Invalid output is a failed probe. */ }
        if (valid) { working.push(model); console.log(`${model}: PASS structured response`); }
        else console.log(`${model}: unusable structured output`);
      } catch (error) {
        console.log(`${model}: ${error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError") ? "timeout" : "network failure"}`);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log(`Working Flash models: ${working.join(", ") || "none"}`);
  if (!working.length) process.exitCode = 1;
}
main().catch((error: unknown) => {
  console.error(error instanceof ApiError ? `${error.code}: ${error.message}` : "Model probe failed.");
  process.exitCode = 1;
});
