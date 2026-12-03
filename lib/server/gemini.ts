import "server-only";
import { ApiError } from "./errors";
import { isRecord } from "./validation";

export const FINGUARD_SYSTEM_INSTRUCTION = "You are FinGuard, a financial fraud prevention assistant. Analyse only the supplied transaction records and detected anomalies. Identify evidence-supported concerns, explain why they matter and recommend safe verification steps. Never invent financial information, identify a recipient as a confirmed criminal, guarantee transaction safety or instruct users to share sensitive banking credentials. Distinguish suspicious activity from confirmed fraud.";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 45_000;
type Fetcher = typeof fetch;
export interface GeminiContent { role: "user" | "model"; parts: { text: string }[] }
export interface GeminiRequest {
  systemInstruction: string;
  contents: GeminiContent[];
  responseSchema?: Record<string, unknown>;
  maxOutputTokens?: number;
}

function apiKey(): string {
  const value = process.env.GEMINI_API_KEY?.trim();
  if (!value || value === "your_api_key_here") throw new ApiError("AI_NOT_CONFIGURED", "Set GEMINI_API_KEY in the server environment before using AI features.", 503);
  return value;
}

function upstreamError(status: number): ApiError {
  if (status === 429) return new ApiError("AI_QUOTA_EXCEEDED", "Gemini quota or rate limit reached. Check your quota and retry later.", 429, true);
  if (status === 401 || status === 403) return new ApiError("AI_ACCESS_DENIED", "Gemini rejected the server credentials or model access. Check the API key and its permissions.", 503);
  if (status === 404) return new ApiError("AI_MODEL_UNAVAILABLE", "The configured Gemini model is unavailable. Run npm run gemini:models and update GEMINI_MODEL.", 503);
  if (status === 400) return new ApiError("AI_REQUEST_REJECTED", "Gemini rejected the request. Check the server API key and model configuration.", 502);
  return new ApiError("AI_UNAVAILABLE", "Gemini is temporarily unavailable. Please retry.", 502, true);
}

async function requestJson(url: string, key: string, init: RequestInit, fetcher: Fetcher): Promise<unknown> {
  try {
    const response = await fetcher(url, {
      ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    });
    if (!response.ok) { await response.body?.cancel(); throw upstreamError(response.status); }
    try { return await response.json() as unknown; }
    catch (error) {
      if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) throw error;
      throw new ApiError("AI_INVALID_RESPONSE", "Gemini returned an unreadable response. Please retry.", 502, true);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError("AI_TIMEOUT", "Gemini timed out. Please retry.", 504, true);
    }
    throw new ApiError("AI_NETWORK_ERROR", "Could not reach Gemini. Please retry.", 502, true);
  }
}

/** Discovers text Flash models actually advertised for this key. Never sends the key in a URL. */
export async function listFlashModels(fetcher: Fetcher = fetch): Promise<string[]> {
  const key = apiKey();
  const models = new Set<string>();
  let pageToken: string | undefined;
  const seenTokens = new Set<string>();
  do {
    const url = new URL(`${API_BASE}/models`);
    url.searchParams.set("pageSize", "1000");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await requestJson(url.toString(), key, { method: "GET" }, fetcher);
    if (!isRecord(response) || !Array.isArray(response.models)) throw new ApiError("AI_INVALID_RESPONSE", "Gemini returned an invalid model list.", 502, true);
    for (const model of response.models) {
      if (!isRecord(model) || typeof model.name !== "string" || !Array.isArray(model.supportedGenerationMethods)) continue;
      const name = model.name.replace(/^models\//, "");
      if (/^gemini-[a-z0-9.-]*flash[a-z0-9.-]*$/.test(name) && !/(image|audio|tts|live|robotics)/.test(name) && model.supportedGenerationMethods.includes("generateContent")) models.add(name);
    }
    pageToken = typeof response.nextPageToken === "string" && response.nextPageToken ? response.nextPageToken : undefined;
    if (pageToken) {
      if (seenTokens.has(pageToken) || seenTokens.size >= 10) throw new ApiError("AI_INVALID_RESPONSE", "Gemini returned an invalid model-list page sequence.", 502, true);
      seenTokens.add(pageToken);
    }
  } while (pageToken);
  return [...models].sort((a, b) => {
    const standard = Number(!/^gemini-\d+(?:\.\d+)*-flash(?:-lite)?$/.test(a)) - Number(!/^gemini-\d+(?:\.\d+)*-flash(?:-lite)?$/.test(b));
    if (standard) return standard;
    const preview = Number(/preview|exp|latest/.test(a)) - Number(/preview|exp|latest/.test(b));
    if (preview) return preview;
    return b.localeCompare(a, "en", { numeric: true });
  });
}

// Cache discovery for ten minutes. Failed discovery is never cached; no automatic generation retries.
let discovered: { key: string; model: string; expiresAt: number } | undefined;
export async function resolveGeminiModel(fetcher: Fetcher = fetch): Promise<string> {
  const configured = process.env.GEMINI_MODEL?.trim().replace(/^models\//, "");
  if (configured) {
    if (!/^gemini-[a-z0-9.-]*flash[a-z0-9.-]*$/.test(configured) || /(image|audio|tts|live)/.test(configured)) {
      throw new ApiError("AI_MODEL_UNAVAILABLE", "GEMINI_MODEL must name a Flash text model returned by npm run gemini:models.", 503);
    }
    return configured;
  }
  const key = apiKey();
  if (fetcher === fetch && discovered?.key === key && discovered.expiresAt > Date.now()) return discovered.model;
  const models = await listFlashModels(fetcher);
  if (!models.length) throw new ApiError("AI_MODEL_UNAVAILABLE", "No Flash text model is available for this API key. Check model access in Google AI Studio.", 503);
  const model = models[0];
  if (fetcher === fetch) discovered = { key, model, expiresAt: Date.now() + 600_000 };
  return model;
}

export async function generateGemini(request: GeminiRequest, fetcher: Fetcher = fetch): Promise<string> {
  const key = apiKey();
  const model = await resolveGeminiModel(fetcher);
  const response = await requestJson(`${API_BASE}/models/${model}:generateContent`, key, {
    method: "POST",
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.systemInstruction }] }, contents: request.contents,
      generationConfig: {
        temperature: 0.2, maxOutputTokens: request.maxOutputTokens ?? 8192,
        ...(request.responseSchema ? { responseMimeType: "application/json", responseJsonSchema: request.responseSchema } : {}),
      },
    }),
  }, fetcher);
  if (!isRecord(response)) throw new ApiError("AI_INVALID_RESPONSE", "Gemini returned an invalid response. Please retry.", 502, true);
  if (isRecord(response.promptFeedback) && response.promptFeedback.blockReason) throw new ApiError("AI_CONTENT_BLOCKED", "Gemini could not process this content. Rephrase the request.", 422);
  const candidate = Array.isArray(response.candidates) ? response.candidates[0] : undefined;
  if (!isRecord(candidate) || candidate.finishReason !== "STOP" || !isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) {
    throw new ApiError("AI_INCOMPLETE_RESPONSE", "Gemini did not finish a usable response. Please retry with fewer records or a shorter message.", 502, true);
  }
  const result = candidate.content.parts.filter((part: unknown) => isRecord(part) && part.thought !== true && typeof part.text === "string")
    .map((part: Record<string, unknown>) => part.text as string).join("").trim();
  if (!result || result.length > 100_000) throw new ApiError("AI_INVALID_RESPONSE", "Gemini returned an empty or oversized response. Please retry.", 502, true);
  return result;
}
