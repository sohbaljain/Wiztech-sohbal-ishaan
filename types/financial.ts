/**
 * FinGuard shared API contract.
 * Coordinate with the backend developer before changing any of these shapes.
 */

export interface Transaction {
  id: string;
  /** Amount in INR */
  amount: number;
  /** ISO 8601 timestamp */
  timestamp: string;
  merchant: string;
  category: string;
  paymentMethod: string;
  location: string;
  description?: string;
}

export type RiskLevel = "low" | "moderate" | "high" | "critical";

export interface TransactionAnalysis {
  transactionId: string;
  /** 0–100. An indicator for review, not a verified probability of fraud. */
  riskScore: number;
  riskLevel: RiskLevel;
  flags: string[];
  explanation: string;
  recommendation: string;
}

/** POST /api/analyze request body */
export interface AnalyzeRequest {
  transactions: Transaction[];
}

/** POST /api/analyze response body */
export interface AnalysisResponse {
  results: TransactionAnalysis[];
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface TransactionContextItem {
  transaction: Transaction;
  analysis?: TransactionAnalysis;
}

/** POST /api/chat request body */
export interface ChatRequest {
  message: string;
  history: ChatMessage[];
  transactionContext: TransactionContextItem[];
}

/** POST /api/chat response body */
export interface ChatResponse {
  reply: string;
}

/** Frontend-only: an alert derived from a flagged analysis result. */
export interface Alert {
  id: string;
  transactionId: string;
  severity: Exclude<RiskLevel, "low">;
  amount: number;
  merchant: string;
  reason: string;
  recommendation: string;
  /** When the analysis that raised this alert completed (ISO 8601) */
  createdAt: string;
  reviewed: boolean;
}

export const CATEGORIES = [
  "Shopping",
  "Food & dining",
  "Groceries",
  "Travel",
  "Utilities",
  "Entertainment",
  "Transfer",
  "Investment",
  "Healthcare",
  "Education",
  "Other",
] as const;

export const PAYMENT_METHODS = ["UPI", "Card", "Bank transfer", "Other"] as const;
