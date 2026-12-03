import type { RiskLevel } from "@/types/financial";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const inrCompact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 });

export const formatINR = (n: number) => inr.format(n);
export const formatINRCompact = (n: number) => inrCompact.format(n);

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short" });
}

export const RISK_META: Record<RiskLevel, { label: string; range: string; color: string; text: string; bg: string; border: string }> = {
  low: { label: "Low risk", range: "0–29", color: "#34d399", text: "text-emerald-300", bg: "bg-emerald-400/10", border: "border-emerald-400/30" },
  moderate: { label: "Moderate risk", range: "30–59", color: "#fbbf24", text: "text-amber-300", bg: "bg-amber-400/10", border: "border-amber-400/30" },
  high: { label: "High risk", range: "60–79", color: "#fb923c", text: "text-orange-300", bg: "bg-orange-400/10", border: "border-orange-400/30" },
  critical: { label: "Critical risk", range: "80–100", color: "#f43f5e", text: "text-rose-300", bg: "bg-rose-500/10", border: "border-rose-500/30" },
};

export const RISK_ORDER: RiskLevel[] = ["critical", "high", "moderate", "low"];

export const newId = () => `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
