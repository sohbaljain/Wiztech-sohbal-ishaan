"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, CheckCircle2, Clock, Info, Lightbulb, RotateCcw, ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, RiskBadge } from "@/components/ui";
import { useFinance } from "@/context/FinanceContext";
import { formatDateTime, formatINR, RISK_META } from "@/lib/format";
import type { Alert } from "@/types/financial";

type Sev = Alert["severity"] | "all";
type Status = "all" | "open" | "reviewed";

export default function AlertsPage() {
  const { alerts, setReviewed, transactions, results, analyzedAt, hydrated } = useFinance();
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
          {([["open", `Open (${counts.open})`], ["reviewed", `Reviewed (${counts.reviewed})`], ["all", `All (${alerts.length})`]] as const).map(([k, l]) => (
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
            return (
              <article key={a.id} className={`card relative overflow-hidden p-5 animate-fade-up transition-opacity ${a.reviewed ? "opacity-70" : ""}`}>
                <span className="absolute inset-y-0 left-0 w-1" style={{ background: m.color }} />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <RiskBadge level={a.severity} score={results[a.transactionId]?.riskScore} />
                      {a.reviewed && <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs text-muted"><CheckCircle2 className="h-3 w-3" /> Reviewed</span>}
                    </div>
                    <h3 className="mt-2 truncate text-lg font-bold">{a.merchant}</h3>
                    <p className="text-xs text-muted"><span className="font-mono">{a.transactionId}</span>{t && <> · {t.paymentMethod} · {formatDateTime(t.timestamp)}</>}</p>
                  </div>
                  <p className="text-xl font-extrabold tabular-nums">{formatINR(a.amount)}</p>
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Reason for flagging</p>
                    <p className="leading-relaxed">{a.reason || "—"}</p>
                  </div>
                  <div className={`rounded-xl border p-3 ${m.border} ${m.bg}`}>
                    <p className={`mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${m.text}`}><Lightbulb className="h-3.5 w-3.5" /> Recommended safety action</p>
                    <p className="leading-relaxed">{a.recommendation || "—"}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                  <span className="flex items-center gap-1.5 text-xs text-muted"><Clock className="h-3.5 w-3.5" /> Alert raised {formatDateTime(a.createdAt)}</span>
                  {a.reviewed ? (
                    <button className="btn btn-ghost !py-1.5" onClick={() => setReviewed(a.id, false)}><RotateCcw className="h-3.5 w-3.5" /> Reopen</button>
                  ) : (
                    <button className="btn btn-primary !py-1.5" onClick={() => setReviewed(a.id, true)}><CheckCircle2 className="h-3.5 w-3.5" /> Mark as reviewed</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
