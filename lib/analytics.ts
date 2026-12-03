import type { FinancialAnalytics, Transaction, TransactionAnalysis } from "../types/financial";

export function isReviewable(result: TransactionAnalysis): boolean {
  return result.riskLevel !== "low" || result.flags.length > 0;
}

/** Browser-safe pure utility. Pass the SAME records and complete API results. Sums use integer paise. */
export function deriveFinancialAnalytics(transactions: readonly Transaction[], results: readonly TransactionAnalysis[]): FinancialAnalytics {
  const analyses = new Map(results.map((result) => [result.transactionId, result]));
  const ids = new Set(transactions.map((transaction) => transaction.id));
  if (ids.size !== transactions.length || analyses.size !== results.length || results.length !== transactions.length || results.some((result) => !ids.has(result.transactionId))) {
    throw new Error("Analytics requires exactly one matching analysis per transaction.");
  }
  const riskDistribution = { low: 0, moderate: 0, high: 0, critical: 0 };
  const days = new Map<string, { count: number; paise: number }>();
  const categories = new Map<string, { count: number; paise: number }>();
  let totalPaise = 0, flaggedPaise = 0, flaggedTransactions = 0, highAndCriticalTransactions = 0;
  for (const transaction of transactions) {
    const analysis = analyses.get(transaction.id)!;
    const paise = Math.round(transaction.amount * 100);
    totalPaise += paise;
    riskDistribution[analysis.riskLevel]++;
    if (isReviewable(analysis)) { flaggedTransactions++; flaggedPaise += paise; }
    if (analysis.riskLevel === "high" || analysis.riskLevel === "critical") highAndCriticalTransactions++;
    // Calendar day in IST, independent of the browser/server timezone.
    const date = new Date(Date.parse(transaction.timestamp) + 330 * 60_000).toISOString().slice(0, 10);
    const day = days.get(date) ?? { count: 0, paise: 0 };
    day.count++; day.paise += paise; days.set(date, day);
    const category = categories.get(transaction.category) ?? { count: 0, paise: 0 };
    category.count++; category.paise += paise; categories.set(transaction.category, category);
  }
  return {
    totalTransactions: transactions.length, totalTransactionValue: totalPaise / 100,
    flaggedTransactions, highAndCriticalTransactions, riskDistribution, totalFlaggedValue: flaggedPaise / 100,
    transactionVolumeOverTime: [...days].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([date, value]) => ({ date, count: value.count, value: value.paise / 100 })),
    spendingByCategory: [...categories].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([category, value]) => ({ category, count: value.count, value: value.paise / 100 })),
  };
}
