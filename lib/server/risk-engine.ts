import type { Transaction, TransactionAnalysis } from "../../types/financial";

export const RISK_RULES = {
  minimumHistory: 5,
  largeAmountMultiplier: 3,
  largeAmountMinimum: 5000,
  rapidWindowMs: 5 * 60_000,
  duplicateWindowMs: 10 * 60_000,
  duplicateTolerance: 0.01,
} as const;

const normalized = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const time = (transaction: Transaction) => Date.parse(transaction.timestamp);
export function sortTransactions(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => time(a) - time(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
export function classifyRisk(score: number): TransactionAnalysis["riskLevel"] {
  return score >= 80 ? "critical" : score >= 60 ? "high" : score >= 30 ? "moderate" : "low";
}
function median(amounts: number[]): number {
  const sorted = [...amounts].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Pure, deterministic: only strictly earlier records are history; input is never mutated. */
export function analyzeTransaction(transaction: Transaction, availableHistory: readonly Transaction[]): TransactionAnalysis {
  const before = availableHistory.filter((item) => item.id !== transaction.id && time(item) < time(transaction));
  const flags: string[] = [];
  let score = 0;
  const add = (weight: number, text: string) => { score += weight; flags.push(`Rule: ${text} (+${weight}).`); };
  const enoughHistory = before.length >= RISK_RULES.minimumHistory;
  const typicalAmount = enoughHistory ? median(before.map((item) => item.amount)) : 0;
  const large = enoughHistory && transaction.amount >= RISK_RULES.largeAmountMinimum && transaction.amount > typicalAmount * RISK_RULES.largeAmountMultiplier;
  if (large) add(25, `Amount ₹${transaction.amount.toFixed(2)} exceeds 3× the previous median ₹${typicalAmount.toFixed(2)}`);

  const istHour = new Date(time(transaction) + 330 * 60_000).getUTCHours();
  if (istHour < 5) add(10, "Payment occurred between 00:00 and 04:59 IST");

  const duplicate = before.some((item) => time(transaction) - time(item) <= RISK_RULES.duplicateWindowMs &&
    normalized(item.merchant) === normalized(transaction.merchant) &&
    Math.abs(item.amount - transaction.amount) <= Math.max(1, item.amount * RISK_RULES.duplicateTolerance));
  const rapid = before.filter((item) => time(transaction) - time(item) <= RISK_RULES.rapidWindowMs).length >= 2;
  // A repeat payment already explains that burst; do not charge both rules for it.
  if (duplicate) add(25, "Exact or near-duplicate payment to the same recipient within 10 minutes (within 1% or ₹1)");
  else if (rapid) add(20, "At least three payments within five minutes");

  // This is a separate compound concern, never a penalty for every new recipient.
  if (large && !before.some((item) => normalized(item.merchant) === normalized(transaction.merchant))) {
    add(15, "Unusually large payment to a recipient absent from earlier records");
  }
  if (enoughHistory) {
    const counts = new Map<string, number>();
    for (const item of before) { const key = normalized(item.location); counts.set(key, (counts.get(key) ?? 0) + 1); }
    const dominant = Math.max(...counts.values());
    if (dominant / before.length >= 0.6 && !counts.has(normalized(transaction.location))) {
      add(15, "Location has not appeared before; at least 60% of earlier payments share a usual location");
    }
  }
  const suspicious = /\b(urgent(?:ly)?|pay\s+(?:now|immediately)|(?:verify|update|complete)\s+(?:your\s+)?kyc|account\s+(?:will\s+be\s+)?(?:blocked|suspended)|(?:claim|release)\s+(?:your\s+)?(?:prize|reward)|(?:share|send|enter)\s+(?:your\s+)?(?:otp|pin|password)|(?:pay|payment|fee)\s+to\s+(?:receive|claim|unlock)|refund\s+(?:processing\s+)?fee)\b/i;
  if (suspicious.test(transaction.description ?? "")) add(20, "Description contains pressure, credential-request or pay-to-receive language; verify the request independently");

  const riskScore = Math.max(0, Math.min(100, score));
  return {
    transactionId: transaction.id, riskScore, riskLevel: classifyRisk(riskScore), flags,
    explanation: flags.length ? `Rule-based review: ${flags.join(" ")} These signals do not establish fraud.` :
      `No configured rule was triggered.${enoughHistory ? "" : " Fewer than five earlier records are available for behavioral comparisons."} A low score does not guarantee safety.`,
    recommendation: flags.length ? "Check whether you authorized this payment. Verify the recipient and request through a trusted independent channel. If unauthorized, contact your bank using its official support channel." :
      "Check that the recipient and amount match your records. Never share OTPs, PINs or passwords.",
  };
}

/** Results follow original input order, even when input is unsorted. */
export function analyzeTransactions(transactions: readonly Transaction[]): TransactionAnalysis[] {
  const sorted = sortTransactions(transactions);
  const byId = new Map(sorted.map((transaction) => [transaction.id, analyzeTransaction(transaction, sorted)]));
  return transactions.map((transaction) => byId.get(transaction.id)!);
}
