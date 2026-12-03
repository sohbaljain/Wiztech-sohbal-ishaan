import { API_BASE_URL, REQUEST_TIMEOUT_MS, USE_MOCK } from "./config";
import { mockAnalyze, mockChat } from "./mock";
import type {
  AnalysisResponse,
  ChatMessage,
  ChatResponse,
  RiskLevel,
  Transaction,
  TransactionAnalysis,
  TransactionContextItem,
} from "@/types/financial";

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new ApiError("The request timed out. The analysis service may be busy — please retry.");
    }
    throw new ApiError("Could not reach the FinGuard backend. Check that the server is running.");
  } finally {
    clearTimeout(timer);
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && ("error" in data || "message" in data)
        ? String((data as Record<string, unknown>).error ?? (data as Record<string, unknown>).message)
        : null) ?? `Request failed with status ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

const LEVELS: RiskLevel[] = ["low", "moderate", "high", "critical"];

function validateAnalysis(data: unknown): AnalysisResponse {
  if (!data || typeof data !== "object" || !Array.isArray((data as AnalysisResponse).results)) {
    throw new ApiError("The backend returned an unexpected analysis format.");
  }
  const results: TransactionAnalysis[] = (data as AnalysisResponse).results
    .filter((r) => r && typeof r.transactionId === "string")
    .map((r) => {
      const score = Math.max(0, Math.min(100, Number(r.riskScore) || 0));
      return {
        transactionId: r.transactionId,
        riskScore: score,
        riskLevel: LEVELS.includes(r.riskLevel) ? r.riskLevel : levelFromScore(score),
        flags: Array.isArray(r.flags) ? r.flags.map(String) : [],
        explanation: String(r.explanation ?? ""),
        recommendation: String(r.recommendation ?? ""),
      };
    });
  return { results };
}

export function levelFromScore(score: number): RiskLevel {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 30) return "moderate";
  return "low";
}

/** POST /api/analyze */
export async function analyzeTransactions(transactions: Transaction[]): Promise<AnalysisResponse> {
  if (USE_MOCK) return mockAnalyze(transactions);
  const data = await postJson<unknown>("/api/analyze", { transactions });
  return validateAnalysis(data);
}

/** POST /api/chat */
export async function sendChatMessage(
  message: string,
  history: ChatMessage[],
  transactionContext: TransactionContextItem[],
): Promise<ChatResponse> {
  if (USE_MOCK) return mockChat(message);
  const data = await postJson<ChatResponse>("/api/chat", { message, history, transactionContext });
  if (!data || typeof data.reply !== "string") {
    throw new ApiError("The assistant returned an unexpected response format.");
  }
  return { reply: data.reply };
}
