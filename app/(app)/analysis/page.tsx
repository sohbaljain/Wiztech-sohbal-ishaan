"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, Lightbulb, ListChecks, ScanSearch, ShieldAlert, Sparkles } from "lucide-react";
import { AnalyseButton, EmptyState, ErrorBanner, PageHeader, RiskBadge, RiskBar } from "@/components/ui";
import { useFinance } from "@/context/FinanceContext";
import { formatDateTime, formatINR, RISK_META, RISK_ORDER } from "@/lib/format";
import type { RiskLevel, Transaction, TransactionAnalysis } from "@/types/financial";

function ResultCard({ t, r, defaultOpen }: { t: Transaction; r: TransactionAnalysis; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const m = RISK_META[r.riskLevel];
  return (
    <div className={`card overflow-hidden animate-fade-up ${open ? "border-white/15" : ""}`}>
      <button className="flex w-full flex-col gap-4 p-5 text-left md:flex-row md:items-center" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border text-xl font-extrabold tabular-nums" style={{ borderColor: `${m.color}55`, color: m.color, background: `${m.color}14` }}>
          {r.riskScore}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold">{t.merchant}</h3>
            <RiskBadge level={r.riskLevel} />
          </div>
          <p className="mt-1 text-xs text-muted">
            <span className="font-mono">{t.id}</span> · {formatDateTime(t.timestamp)} · {t.paymentMethod} · {t.location}
          </p>
          <div className="mt-3 max-w-md"><RiskBar score={r.riskScore} level={r.riskLevel} /></div>
        </div>
        <div className="flex items-center gap-4 md:flex-col md:items-end md:gap-1">
          <p className="text-lg font-extrabold tabular-nums">{formatINR(t.amount)}</p>
          <p className="text-xs text-muted">{r.flags.length} pattern{r.flags.length === 1 ? "" : "s"} found</p>
        </div>
        <ChevronDown className={`hidden h-5 w-5 shrink-0 text-muted transition-transform duration-300 md:block ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          <div className="grid gap-4 border-t border-line p-5 md:grid-cols-3">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><ShieldAlert className="h-3.5 w-3.5" /> Suspicious patterns</p>
              {r.flags.length ? (
                <ul className="space-y-1.5">
                  {r.flags.map((f, i) => (
                    <li key={i} className="flex gap-2 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: m.color }} />{f}</li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted">No suspicious patterns identified.</p>}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Sparkles className="h-3.5 w-3.5" /> AI explanation</p>
              <p className="text-sm leading-relaxed text-ink/90">{r.explanation || "No explanation provided."}</p>
            </div>
            <div className={`rounded-xl border p-4 ${m.border} ${m.bg}`}>
              <p className={`mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${m.text}`}><Lightbulb className="h-3.5 w-3.5" /> Recommended action</p>
              <p className="text-sm leading-relaxed">{r.recommendation || "No recommendation provided."}</p>
            </div>
            {(t.description || t.category) && (
              <p className="text-xs text-muted md:col-span-3">Category: {t.category}{t.description ? ` · Note: ${t.description}` : ""}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingState({ count }: { count: number }) {
  return (
    <div className="space-y-4" aria-live="polite" aria-busy="true">
      <div className="card relative overflow-hidden p-6">
        <div className="scan pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-brand/10 to-transparent" />
        <div className="flex items-center gap-4">
          <div className="relative grid h-12 w-12 place-items-center">
            <span className="pulse-ring absolute inset-0 rounded-full border border-brand/50" />
            <ScanSearch className="h-6 w-6 text-brand" />
          </div>
          <div>
            <p className="font-bold">Analysing {count} transaction{count === 1 ? "" : "s"}…</p>
            <p className="text-sm text-muted">Detecting suspicious patterns, scoring risk and generating explanations.</p>
          </div>
        </div>
      </div>
      {Array.from({ length: Math.min(4, count) }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 p-5">
          <div className="skeleton h-14 w-14 rounded-2xl" />
          <div className="flex-1 space-y-2"><div className="skeleton h-4 w-1/3 rounded" /><div className="skeleton h-3 w-1/2 rounded" /><div className="skeleton h-1.5 w-2/5 rounded" /></div>
        </div>
      ))}
    </div>
  );
}

export default function AnalysisPage() {
  const { transactions, results, isAnalyzing, analysisError, runAnalysis, clearAnalysisError, analyzedAt, isStale, hydrated } = useFinance();
  const [filter, setFilter] = useState<RiskLevel | "all">("all");
  const [sort, setSort] = useState<"risk" | "amount" | "date">("risk");

  const rows = useMemo(() => {
    const list = transactions.filter((t) => results[t.id]).map((t) => ({ t, r: results[t.id] }));
    const counts = Object.fromEntries(RISK_ORDER.map((l) => [l, list.filter((x) => x.r.riskLevel === l).length])) as Record<RiskLevel, number>;
    const shown = list
      .filter((x) => filter === "all" || x.r.riskLevel === filter)
      .sort((a, b) => sort === "risk" ? b.r.riskScore - a.r.riskScore : sort === "amount" ? b.t.amount - a.t.amount : +new Date(b.t.timestamp) - +new Date(a.t.timestamp));
    return { list, shown, counts };
  }, [transactions, results, filter, sort]);

  const hasResults = rows.list.length > 0;

  return (
    <>
      <PageHeader
        eyebrow="Fraud analysis"
        title="Risk analysis results"
        description={analyzedAt ? `Last analysed ${formatDateTime(analyzedAt)} · ${rows.list.length} transaction${rows.list.length === 1 ? "" : "s"} scored` : "Run the analysis to score your transactions for suspicious activity."}
        actions={<AnalyseButton navigate={false} />}
      />

      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-2" />
        Risk scores are indicators to help you prioritise review — not verified probabilities of fraud. Contact your bank through official channels if you suspect fraud.
      </div>

      {analysisError && <ErrorBanner message={analysisError} onRetry={() => runAnalysis()} onDismiss={clearAnalysisError} />}
      {isStale && !isAnalyzing && <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Some transactions were added after the last analysis and are not scored yet. Run the analysis again to include them.</p>}

      {isAnalyzing ? (
        <LoadingState count={transactions.length} />
      ) : !hydrated ? null : transactions.length === 0 ? (
        <div className="card"><EmptyState icon={ListChecks} title="No transactions to analyse" description="Add transactions or load the fictional sample dataset first." action={<Link href="/transactions" className="btn btn-primary">Go to transactions</Link>} /></div>
      ) : !hasResults ? (
        <div className="card"><EmptyState icon={ScanSearch} title="Not analysed yet" description={`${transactions.length} transaction${transactions.length === 1 ? " is" : "s are"} ready. Run the analysis to get risk scores, flagged patterns and AI explanations.`} action={<AnalyseButton navigate={false} />} /></div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {RISK_ORDER.map((l) => {
              const m = RISK_META[l];
              const active = filter === l;
              return (
                <button key={l} onClick={() => setFilter(active ? "all" : l)} aria-pressed={active}
                  className={`card card-hover p-4 text-left ${active ? "!border-white/30" : ""}`}>
                  <div className="flex items-center justify-between"><span className={`text-xs font-semibold ${m.text}`}>{m.label}</span><span className="text-[0.7rem] text-muted">{m.range}</span></div>
                  <p className="mt-1 text-3xl font-extrabold tabular-nums">{rows.counts[l]}</p>
                </button>
              );
            })}
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-xl border border-line p-1">
              {(["all", ...RISK_ORDER] as const).map((l) => (
                <button key={l} onClick={() => setFilter(l)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${filter === l ? "bg-white/[0.08] text-ink" : "text-muted hover:text-ink"}`}>{l}</button>
              ))}
            </div>
            <select className="input !w-auto ml-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort results">
              <option value="risk">Sort: highest risk</option>
              <option value="amount">Sort: highest amount</option>
              <option value="date">Sort: most recent</option>
            </select>
          </div>
          <div className="space-y-3">
            {rows.shown.length === 0 ? (
              <div className="card"><EmptyState icon={ScanSearch} title="Nothing in this category" description="No analysed transactions match this risk level." /></div>
            ) : rows.shown.map(({ t, r }, i) => <ResultCard key={t.id} t={t} r={r} defaultOpen={i === 0 && filter === "all"} />)}
          </div>
        </>
      )}
    </>
  );
}
