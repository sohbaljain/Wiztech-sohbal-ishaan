"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Bell, CheckCircle2, IndianRupee, ListChecks, ShieldAlert, Siren, Activity } from "lucide-react";
import { AnalyseButton, AnimatedNumber, EmptyState, ErrorBanner, PageHeader, RiskBadge } from "@/components/ui";
import { ActivityChart, DonutChart, type ActivityPoint } from "@/components/charts";
import { TransactionTable } from "@/components/TransactionTable";
import { useFinance } from "@/context/FinanceContext";
import { formatDate, formatDateTime, formatINR, RISK_META, RISK_ORDER } from "@/lib/format";
import { getSampleTransactions } from "@/lib/sampleData";
import { presentAnalysis } from "@/lib/analysis-presentation";
import { deriveFinancialAnalytics, isReviewable } from "@/lib/analytics";

function StatCard({ icon: Icon, label, value, format, accent, sub, delay }: { icon: React.ElementType; label: string; value: number; format?: (n: number) => string; accent: string; sub: string; delay: number }) {
  return (
    <div className="card card-hover relative overflow-hidden p-5 animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl" style={{ background: `${accent}22` }} />
      <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl border border-line" style={{ color: accent, background: `${accent}12` }}><Icon className="h-5 w-5" /></div>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums"><AnimatedNumber value={value} format={format} /></p>
      <p className="mt-1 text-xs text-muted">{sub}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { transactions, results, alerts, analysisError, clearAnalysisError, analyzedAt, addTransactions, hydrated, isStale, selectTransaction } = useFinance();

  const stats = useMemo(() => {
    const analysed = transactions.filter((t) => results[t.id]);
    const analytics = deriveFinancialAnalytics(analysed, analysed.map((transaction) => results[transaction.id]));
    const totalValue = transactions.reduce((s, t) => s + Math.round(t.amount * 100), 0) / 100;
    const distribution = [
      ...RISK_ORDER.map((l) => ({ key: l, label: RISK_META[l].label, color: RISK_META[l].color, value: analytics.riskDistribution[l] })),
      { key: "none", label: "Not analysed", color: "#334155", value: transactions.length - analysed.length },
    ];

    // activity by day: last up to 10 distinct days present in data
    const byDay = new Map<string, ActivityPoint>();
    for (const t of transactions) {
      const d = new Date(t.timestamp);
      if (isNaN(d.getTime())) continue;
      const key = new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
      const p = byDay.get(key) ?? { key, label: formatDate(t.timestamp), total: 0, flagged: 0, count: 0, flaggedCount: 0 };
      p.total += t.amount; p.count++;
      const r = results[t.id];
      if (r && isReviewable(r)) { p.flagged += t.amount; p.flaggedCount++; }
      byDay.set(key, p);
    }
    const activity = [...byDay.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-10);
    const recent = [...transactions].sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp)).slice(0, 6);
    return { analysed: analysed.length, flagged: analytics.flaggedTransactions, flaggedValue: analytics.totalFlaggedValue, highRisk: analytics.highAndCriticalTransactions, totalValue, distribution, activity, recent };
  }, [transactions, results]);

  const priority = [...alerts].sort((a, b) => results[b.transactionId].riskScore - results[a.transactionId].riskScore)[0];
  if (!hydrated) return null;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Financial safety dashboard"
        description={analyzedAt ? `Based on ${stats.analysed} analysed of ${transactions.length} transactions · last analysis ${formatDateTime(analyzedAt)}` : "All metrics are calculated from the transactions in this session and their analysis results."}
        actions={<AnalyseButton />}
      />
      {analysisError && <ErrorBanner message={analysisError} onDismiss={clearAnalysisError} />}
      {isStale && <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Transactions changed since the last analysis. Run analysis again to update risk scores and historical comparisons.</p>}

      {transactions.length === 0 ? (
        <div className="card">
          <EmptyState icon={Activity} title="No transaction data yet" description="Your dashboard fills in from real session data. Add transactions or load the fictional sample dataset to begin."
            action={<div className="flex flex-wrap justify-center gap-2"><button className="btn btn-primary" onClick={() => addTransactions(getSampleTransactions())}>Load sample dataset</button><Link href="/transactions" className="btn btn-ghost">Add transactions</Link></div>} />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ListChecks} label="Transactions analysed" value={stats.analysed} accent="#3b82f6" sub={`of ${transactions.length} in session`} delay={0} />
            <StatCard icon={IndianRupee} label="Total transaction value" value={stats.totalValue} format={(n) => formatINR(n)} accent="#2ee6a6" sub="across all transactions" delay={80} />
            <StatCard icon={ShieldAlert} label="Flagged transactions" value={stats.flagged} accent="#fbbf24" sub={`${formatINR(stats.flaggedValue)} flagged value · includes contextual concerns`} delay={160} />
            <StatCard icon={Siren} label="High-risk transactions" value={stats.highRisk} accent="#f43f5e" sub="high or critical risk" delay={240} />
          </div>

          {priority && <section className="priority-panel mt-4 flex flex-col gap-4 rounded-2xl border border-brand/30 bg-gradient-to-r from-brand/10 to-brand-2/5 p-4 sm:flex-row sm:items-center"><div className="flex-1"><p className="section-label text-brand">Priority review{priority.reviewed ? " · already reviewed" : ""}</p><div className="mt-2 flex flex-wrap items-center gap-2"><h2 className="font-bold">{priority.merchant}</h2><RiskBadge level={results[priority.transactionId].riskLevel} score={results[priority.transactionId].riskScore} /><strong className="ml-auto text-xl tabular-nums sm:ml-2">{formatINR(priority.amount)}</strong></div><p className="mt-1 text-sm text-muted">{presentAnalysis(results[priority.transactionId]).reasons[0] || "Review this contextual finding."}</p></div><Link href="/analysis" onClick={() => selectTransaction(priority.transactionId)} className="btn btn-primary !py-2">Open fraud analysis</Link></section>}

          <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <section className="card p-6 animate-fade-up" style={{ animationDelay: "200ms" }}>
              <h2 className="text-lg font-bold">Risk distribution</h2>
              <p className="mb-6 text-xs text-muted">Classification of transactions in this session</p>
              <DonutChart data={stats.distribution} centerValue={transactions.length} centerLabel="transactions" />
            </section>
            <section className="card p-6 animate-fade-up" style={{ animationDelay: "280ms" }}>
              <h2 className="text-lg font-bold">Transaction activity</h2>
              <p className="mb-6 text-xs text-muted">Daily value with flagged share {stats.activity.length >= 10 ? "(latest 10 days)" : ""}</p>
              <ActivityChart data={stats.activity} />
            </section>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
            <section className="card animate-fade-up" style={{ animationDelay: "360ms" }}>
              <div className="flex items-center justify-between p-5 pb-3">
                <h2 className="text-lg font-bold">Recent transactions</h2>
                <Link href="/transactions" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
              </div>
              <TransactionTable rows={stats.recent} results={results} compact />
            </section>
            <section className="card p-5 animate-fade-up" style={{ animationDelay: "440ms" }}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">Security alerts</h2>
                <Link href="/alerts" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">All <ArrowRight className="h-4 w-4" /></Link>
              </div>
              {alerts.length === 0 ? (
                <EmptyState icon={analyzedAt ? CheckCircle2 : Bell} title={analyzedAt ? "No alerts" : "No alerts yet"} description={analyzedAt ? "No transactions were flagged in the latest analysis." : "Alerts appear after the analysis flags transactions."} />
              ) : (
                <ul className="space-y-2">
                  {alerts.slice(0, 5).map((a) => (
                    <li key={a.id}>
                      <Link href="/alerts" className={`block rounded-xl border border-line p-3 transition hover:border-white/20 hover:bg-white/[0.02] ${a.reviewed ? "opacity-60" : ""}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">{a.merchant}</span>
                          <RiskBadge level={a.severity} />
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-muted">{a.reason}</p>
                        <p className="mt-1 text-xs font-semibold tabular-nums">{formatINR(a.amount)}{a.reviewed && <span className="ml-2 font-normal text-muted">· Reviewed</span>}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
