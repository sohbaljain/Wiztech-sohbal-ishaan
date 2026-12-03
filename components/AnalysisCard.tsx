"use client";

import { useRouter } from "next/navigation";
import { Bot, ChevronDown, Lightbulb, Sparkles } from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { RiskBadge, RiskBar } from "./ui";
import { PatternTrace } from "./PatternTrace";
import { concise, presentAnalysis } from "@/lib/analysis-presentation";
import { formatDateTime, formatINR, RISK_META } from "@/lib/format";
import type { Transaction, TransactionAnalysis } from "@/types/financial";

export function AnalysisCard({ t, r, open, onToggle, onSelect }: { t: Transaction; r: TransactionAnalysis; open: boolean; onToggle: () => void; onSelect: (id: string) => void }) {
  const router = useRouter();
  const { transactions, results, selectTransaction } = useFinance();
  const m = RISK_META[r.riskLevel];
  const view = presentAnalysis(r);
  return <article id={`analysis-${t.id}`} data-risk={r.riskLevel} className={`card scroll-mt-8 overflow-hidden ${open ? "analysis-selected" : ""}`}>
    <button className="grid w-full grid-cols-[3.5rem_1fr_1rem] items-start gap-3 p-4 text-left sm:flex sm:items-center sm:gap-4" onClick={onToggle} aria-expanded={open} aria-controls={`details-${t.id}`}>
      <div className="risk-number grid h-14 w-14 shrink-0 place-items-center rounded-2xl border font-mono text-2xl font-bold tabular-nums" style={{ color: m.color, background: `${m.color}12`, borderColor: `${m.color}40` }}>{r.riskScore}</div>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{t.merchant}</h3><RiskBadge level={r.riskLevel} />{r.riskLevel === "low" && r.flags.length > 0 && <span className="review-label">Review suggested</span>}</div><p className="mt-1 text-xs text-muted">{formatDateTime(t.timestamp)} · {t.location} · {t.paymentMethod}</p><div className="mt-2 max-w-sm"><RiskBar score={r.riskScore} level={r.riskLevel} /></div></div>
      <div className="col-start-2 row-start-2 text-left sm:ml-auto sm:text-right"><p className="text-base font-extrabold tabular-nums sm:text-xl">{formatINR(t.amount)}</p><p className="mt-1 hidden font-mono text-xs text-muted sm:block">{t.id}</p></div>
      <ChevronDown className={`col-start-3 row-start-1 mt-2 h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <div id={`details-${t.id}`} className="space-y-4 border-t border-line p-4 animate-fade-in sm:p-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section><p className="section-label">Risk breakdown <span className="font-normal normal-case tracking-normal">· actual rule points</span></p>
          {view.contributions.length ? <ul className="mt-3 space-y-3">{view.contributions.map((factor) => <li key={factor.original} title={factor.original}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{factor.label}</span><strong className="risk-number font-mono tabular-nums" style={{ color: m.color }}>{factor.points > 0 ? "+" : ""}{factor.points}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="contribution-bar h-full rounded-full" style={{ width: `${Math.min(100, Math.abs(factor.points))}%`, background: m.color }} /></div></li>)}</ul> : <p className="mt-3 text-sm text-muted">No numerical risk rules triggered. A low score does not guarantee safety.</p>}
          {view.ruleTotal > r.riskScore && view.ruleTotal > 100 && r.riskScore === 100 && <p className="mt-3 text-xs text-muted">Rule total {view.ruleTotal}; the final score is capped at 100.</p>}
        </section>
        <section className="rounded-xl border border-line bg-surface-2/40 p-4"><p className="section-label flex items-center gap-2"><Sparkles className="h-4 w-4 text-brand" /> AI context <span className="font-normal normal-case tracking-normal">· no additional score</span></p><p className="mt-3 text-sm leading-relaxed">{view.summary || "No contextual explanation supplied."}</p>
          {view.aiFlags.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{view.aiFlags.slice(0, 2).map((flag) => <li key={flag} title={flag} className="rounded-lg border border-line px-2 py-1 text-xs text-muted">{concise(flag, 80)}</li>)}</ul>}
          <details className="disclosure mt-3"><summary>View full analysis</summary><div className="mt-3 space-y-3 text-sm leading-relaxed text-muted"><p className="whitespace-pre-line">{r.explanation}</p><ul>{r.flags.map((flag, index) => <li key={index} className="mt-2">{flag}</li>)}</ul><p>{t.category} · {t.id}</p>{t.description && <p>Original description: {t.description}</p>}</div></details>
        </section>
      </div>
      <section className="flex flex-col gap-3 rounded-xl border border-brand/25 bg-brand/5 p-4 sm:flex-row sm:items-start"><Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-brand" /><div className="flex-1"><p className="section-label">Your next step</p><p className="mt-1 text-sm font-semibold">{view.primaryAction}</p><details className="disclosure mt-2"><summary>More safety guidance</summary><p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{r.recommendation}</p></details></div><button className="btn btn-ghost !text-xs" onClick={() => { selectTransaction(t.id); router.push("/assistant"); }}><Bot className="h-4 w-4" />Ask FinGuard about this</button></section>
      <PatternTrace selected={t} transactions={transactions} results={results} onSelect={onSelect} />
    </div>}
  </article>;
}
