/**
 * MOCK DATA — for frontend development only.
 * Used only when NEXT_PUBLIC_USE_MOCK=true (see lib/config.ts).
 * These are NOT fraud detection results. Scores are pseudo-random placeholders
 * derived from the transaction id so the UI can be previewed without the backend.
 */
import type { AnalysisResponse, ChatResponse, RiskLevel, Transaction } from "@/types/financial";

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function level(score: number): RiskLevel {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 30) return "moderate";
  return "low";
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockAnalyze(transactions: Transaction[]): Promise<AnalysisResponse> {
  await delay(1200);
  return {
    results: transactions.map((t) => {
      const score = hash(t.id) % 101;
      const lvl = level(score);
      return {
        transactionId: t.id,
        riskScore: score,
        riskLevel: lvl,
        flags: lvl === "low" ? [] : ["[MOCK] Placeholder pattern", "[MOCK] Illustrative flag"],
        explanation: `[MOCK] Placeholder explanation for ${t.merchant}. Connect the backend to see real AI analysis.`,
        recommendation:
          lvl === "low" ? "[MOCK] No action needed." : "[MOCK] Review this transaction with your bank.",
      };
    }),
  };
}

export async function mockChat(message: string): Promise<ChatResponse> {
  await delay(900);
  return {
    reply: `[MOCK] This is a placeholder reply to: "${message}". Connect the backend to use the Gemini-powered assistant.`,
  };
}
