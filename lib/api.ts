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
  let data: unknown = null;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    try { data = await res.json(); } catch { /* Non-JSON is rejected below. */ }
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new ApiError("The request timed out. The analysis service may be busy — please retry.");
    }
    throw new ApiError("Could not reach the FinGuard backend. Check that the server is running.");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = data && typeof data === "object" ? data as Record<string, unknown> : {};
    const error = body.error;
    const detail = error && typeof error === "object" ? error as Record<string, unknown> : {};
    const msg = typeof detail.message === "string" ? detail.message : typeof error === "string" ? error :
      typeof body.message === "string" ? body.message : `Request failed with status ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

const LEVELS: RiskLevel[] = ["low", "moderate", "high", "critical"];

function validateAnalysis(data: unknown, transactions: Transaction[]): AnalysisResponse {
  if (!data || typeof data !== "object" || !Array.isArray((data as AnalysisResponse).results)) {
    throw new ApiError("The backend returned an unexpected analysis format.");
  }
  const results = (data as AnalysisResponse).results;
  const expected = new Set(transactions.map((transaction) => transaction.id));
  const seen = new Set<string>();
  if (results.length !== transactions.length || results.some((result) => {
    if (!result || !expected.has(result.transactionId) || seen.has(result.transactionId) ||
      !Number.isInteger(result.riskScore) || result.riskScore < 0 || result.riskScore > 100 ||
      !LEVELS.includes(result.riskLevel) || result.riskLevel !== levelFromScore(result.riskScore) ||
      !Array.isArray(result.flags) || !result.flags.every((flag) => typeof flag === "string") ||
      typeof result.explanation !== "string" || typeof result.recommendation !== "string") return true;
    seen.add(result.transactionId);
    return false;
  })) throw new ApiError("The backend returned incomplete or invalid analysis results. Please retry.");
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
  return validateAnalysis(data, transactions);
}

/** POST /api/chat */
export async function sendChatMessage(
  message: string,
  history: ChatMessage[],
  transactionContext: TransactionContextItem[],
): Promise<ChatResponse> {
  if (USE_MOCK) return mockChat(message);
  // Preserve the server contract and recompute findings from the full supplied history.
  const boundedHistory: ChatMessage[] = [];
  let characters = 0;
  for (const entry of history.slice(-12).reverse()) {
    if (characters + entry.content.length > 12_000) break;
    boundedHistory.unshift(entry);
    characters += entry.content.length;
  }
  const data = await postJson<ChatResponse>("/api/chat", {
    message, history: boundedHistory,
    transactionContext: transactionContext.map((item) => item.transaction),
  });
  if (!data || typeof data.reply !== "string") {
    throw new ApiError("The assistant returned an unexpected response format.");
  }
  return { reply: data.reply };
}
