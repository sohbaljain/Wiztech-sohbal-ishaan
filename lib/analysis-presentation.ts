import type { Transaction, TransactionAnalysis } from "../types/financial";
// This engine module is pure TypeScript: no environment access or Gemini client.
import { RISK_RULES } from "./server/risk-engine";

export function concise(text: string, limit = 210): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  return clean.slice(0, limit).replace(/\s+\S*$/, "") + "…";
}

export function factorLabel(flag: string): string {
  if (/exceeds 3×|previous median/i.test(flag)) return "Unusually large payment";
  if (/duplicate payment/i.test(flag)) return "Possible duplicate payment";
  if (/three payments|five minutes/i.test(flag)) return "Rapid consecutive payments";
  if (/recipient absent/i.test(flag)) return "New recipient + large payment";
  if (/location has not appeared/i.test(flag)) return "Unfamiliar recorded location";
  if (/00:00|04:59/i.test(flag)) return "Overnight payment (IST)";
  if (/description contains/i.test(flag)) return "Suspicious request wording";
  return concise(flag.replace(/^Rule:\s*/, "").replace(/\s*\([+-]\d+\)\.?$/, ""), 80);
}

export function presentAnalysis(result: TransactionAnalysis) {
  const contributions = result.flags.flatMap((flag) => {
    if (!flag.startsWith("Rule:")) return [];
    const match = /\(([+-]\d+)\)\.?$/.exec(flag.trim());
    return match ? [{ label: factorLabel(flag), points: Number(match[1]), original: flag }] : [];
  });
  const aiFlags = result.flags.filter((flag) => flag.startsWith("AI context:")).map((flag) => flag.replace(/^AI context:\s*/, ""));
  const contextual = result.explanation.split("AI context:").slice(1).join("AI context:").trim();
  const primaryAction = result.recommendation.split("AI suggestion:")[0].match(/[^.!?]+[.!?]?(?:\s|$)/)?.[0]?.trim() || result.recommendation;
  const reasons = [...contributions.map((item) => item.label), ...aiFlags.map((flag) => concise(flag, 80))].slice(0, 3);
  return { contributions, aiFlags, summary: concise(contextual || result.explanation), primaryAction, reasons, ruleTotal: contributions.reduce((sum, item) => sum + item.points, 0) };
}

const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
export function transactionRelationship(a: Transaction, b: Transaction): string[] {
  if (a.id === b.id) return [];
  const gap = Math.abs(Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const sameMerchant = normalize(a.merchant) === normalize(b.merchant);
  const earlier = Date.parse(a.timestamp) < Date.parse(b.timestamp) ? a : b;
  const duplicate = sameMerchant && gap > 0 && gap <= RISK_RULES.duplicateWindowMs && Math.abs(a.amount - b.amount) <= Math.max(1, earlier.amount * RISK_RULES.duplicateTolerance);
  const rapid = gap > 0 && gap <= RISK_RULES.rapidWindowMs;
  const reasons: string[] = [];
  if (sameMerchant) reasons.push("Same normalized recipient");
  if (duplicate) reasons.push(a.amount === b.amount ? "Identical payment amounts within 10 minutes" : "Amounts within the duplicate rule's 1% / ₹1 tolerance");
  if (rapid) reasons.push(gap < 60_000 ? `${Math.round(gap / 1000)} seconds apart` : `${Number((gap / 60_000).toFixed(1))} minutes apart`);
  if ((sameMerchant || rapid) && gap <= RISK_RULES.duplicateWindowMs && normalize(a.location) !== normalize(b.location)) reasons.push("Different recorded locations; verify the records");
  return reasons;
}

export function buildPatternTrace(selected: Transaction, transactions: readonly Transaction[]) {
  const related = transactions.filter((item) => transactionRelationship(selected, item).length > 0)
    .sort((a, b) => Math.abs(Date.parse(a.timestamp) - Date.parse(selected.timestamp)) - Math.abs(Date.parse(b.timestamp) - Date.parse(selected.timestamp)));
  if (!related.length) return null;
  const nodes = [selected, ...related.slice(0, 8)].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp) || a.id.localeCompare(b.id));
  return { nodes, matchingRecords: related.length + 1, combinedValue: nodes.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100 };
}
