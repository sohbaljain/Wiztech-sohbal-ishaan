"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, CheckCircle2, Info, Lightbulb, RotateCcw, ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, RiskBadge } from "@/components/ui";
import { useFinance } from "@/context/FinanceContext";
import { formatDateTime, formatINR, RISK_META } from "@/lib/format";
import { presentAnalysis } from "@/lib/analysis-presentation";
import type { Alert } from "@/types/financial";

type Sev = Alert["severity"] | "all";
type Status = "all" | "open" | "reviewed";

export default function AlertsPage() {
  const { alerts, setReviewed, transactions, results, analyzedAt, hydrated, selectTransaction } = useFinance();
  const [sev, setSev] = useState<Sev>("all");
  const [status, setStatus] = useState<Status>("open");

  const txById = useMemo(() => new Map(transactions.map((t) => [t.id, t])), [transactions]);
  const shown = alerts.filter((a) => (sev === "all" || a.severity === sev) && (status === "all" || (status === "reviewed" ? a.reviewed : !a.reviewed)));
  const counts = {
    open: alerts.filter((a) => !a.reviewed).length,
    reviewed: alerts.filter((a) => a.reviewed).length,
  };

  if (!hydrated) return null;

  return (
    <>
      <PageHeader eyebrow="Smart alerts" title="Security alerts" description="Review moderate-to-critical risk and any rule-based or AI contextual flags, including low-score concerns." />

      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-2" />
        Marking an alert as reviewed only records that you have looked at it. It does not mark the transaction as safe or change its risk score.
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl border border-line p-1" role="tablist" aria-label="Review status">
          {([["open", `Pending (${counts.open})`], ["reviewed", `Reviewed (${counts.reviewed})`], ["all", `All (${alerts.length})`]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={status === k} onClick={() => setStatus(k)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${status === k ? "bg-white/[0.08] text-ink" : "text-muted hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        <div className="flex gap-1 rounded-xl border border-line p-1" aria-label="Severity filter">
          {(["all", "critical", "high", "moderate", "low"] as const).map((k) => (
            <button key={k} aria-pressed={sev === k} onClick={() => setSev(k)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${sev === k ? "bg-white/[0.08] text-ink" : "text-muted hover:text-ink"}`}>
              {k !== "all" && <span className="h-1.5 w-1.5 rounded-full" style={{ background: RISK_META[k].color }} />}{k}
            </button>
          ))}
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="card">
          {analyzedAt ? (
            <EmptyState icon={ShieldCheck} title="No alerts raised" description="None of the analysed transactions were flagged. Keep monitoring new activity." />
          ) : (
            <EmptyState icon={Bell} title="No alerts yet" description={Object.keys(results).length === 0 ? "Run the fraud analysis to generate alerts for suspicious transactions." : ""} action={<Link href={transactions.length ? "/analysis" : "/transactions"} className="btn btn-primary">{transactions.length ? "Go to analysis" : "Add transactions"}</Link>} />
          )}
        </div>
      ) : shown.length === 0 ? (
        <div className="card"><EmptyState icon={CheckCircle2} title="Nothing here" description="No alerts match these filters." action={<button className="btn btn-ghost" onClick={() => { setSev("all"); setStatus("all"); }}>Show all alerts</button>} /></div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((a) => {
            const m = RISK_META[a.severity];
            const t = txById.get(a.transactionId);
            const view = presentAnalysis(results[a.transactionId]);
            return (
              <article key={a.id} className={`card relative overflow-hidden p-4 animate-fade-up ${a.reviewed ? "opacity-75" : ""}`}>
                <span className="absolute inset-y-0 left-0 w-1" style={{ background: m.color }} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="mb-2 flex flex-wrap items-center gap-2"><RiskBadge level={a.severity} score={results[a.transactionId]?.riskScore} />{a.severity === "low" && <span className="review-label">Review suggested</span>}{a.reviewed && <span className="text-xs text-muted">Reviewed</span>}</div><h3 className="font-bold">{a.merchant}</h3><p className="mt-1 font-mono text-xs text-muted">{a.transactionId}</p></div>
                  <p className="shrink-0 text-xl font-extrabold tabular-nums">{formatINR(a.amount)}</p>
                </div>
                <ul className="my-3 flex flex-wrap gap-1.5">{view.reasons.map((reason) => <li key={reason} className="rounded-md border border-line bg-surface-2/40 px-2 py-1 text-xs">{reason}</li>)}</ul>
                <div className="rounded-lg border border-brand/20 bg-brand/5 px-3 py-2.5 text-sm"><p className="flex items-start gap-2"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{view.primaryAction}</p></div>
                <details className="disclosure mt-3"><summary>View details</summary><div className="mt-3 space-y-3 text-sm leading-relaxed text-muted"><p>{t && `${t.paymentMethod} · ${t.location} · ${formatDateTime(t.timestamp)}`}</p><p className="whitespace-pre-line">{results[a.transactionId].explanation}</p><p>{a.reason}</p><p className="whitespace-pre-line">{a.recommendation}</p><Link href="/analysis" className="text-brand underline" onClick={() => selectTransaction(a.transactionId)}>Open transaction analysis</Link></div></details>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3"><span className="text-xs text-muted">Raised {formatDateTime(a.createdAt)}</span><button className={`btn ${a.reviewed ? "btn-ghost" : "btn-primary"} !px-3 !py-2 !text-xs`} onClick={() => setReviewed(a.id, !a.reviewed)}>{a.reviewed ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{a.reviewed ? "Reopen" : "Mark as reviewed"}</button></div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
