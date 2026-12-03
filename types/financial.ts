// Shared contract: all amounts are INR. These three interfaces must stay stable.
export interface Transaction {
  id: string;
  amount: number;
  timestamp: string;
  merchant: string;
  category: string;
  paymentMethod: string;
  location: string;
  description?: string;
}

export interface TransactionAnalysis {
  transactionId: string;
  riskScore: number;
  riskLevel: "low" | "moderate" | "high" | "critical";
  flags: string[];
  explanation: string;
  recommendation: string;
}

export interface AnalysisResponse {
  results: TransactionAnalysis[];
}

export type RiskLevel = TransactionAnalysis["riskLevel"];
export type ChatRole = "user" | "assistant";
export interface AnalyzeRequest { transactions: Transaction[] }
// Frontend convenience type. lib/api.ts unwraps records before sending chat context.
export interface TransactionContextItem { transaction: Transaction; analysis?: TransactionAnalysis }

export interface Alert {
  id: string;
  transactionId: string;
  severity: RiskLevel;
  amount: number;
  merchant: string;
  reason: string;
  recommendation: string;
  createdAt: string;
  reviewed: boolean;
}

export const CATEGORIES = ["Shopping", "Food & dining", "Groceries", "Travel", "Utilities", "Entertainment", "Transfer", "Investment", "Healthcare", "Education", "Other"] as const;
export const PAYMENT_METHODS = ["UPI", "Card", "Bank transfer", "Other"] as const;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  history: ChatMessage[];
  transactionContext: Transaction[];
}

export interface ChatResponse { reply: string }

export interface ApiErrorResponse {
  error: { code: string; message: string; retryable: boolean };
}

export interface FinancialAnalytics {
  totalTransactions: number;
  totalTransactionValue: number;
  flaggedTransactions: number;
  highAndCriticalTransactions: number;
  riskDistribution: Record<TransactionAnalysis["riskLevel"], number>;
  transactionVolumeOverTime: { date: string; count: number; value: number }[];
  spendingByCategory: { category: string; count: number; value: number }[];
  totalFlaggedValue: number;
}
