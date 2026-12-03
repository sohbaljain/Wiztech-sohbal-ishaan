"use client";

import { useState } from "react";
import { GitBranch, MapPin } from "lucide-react";
import { buildPatternTrace, transactionRelationship } from "@/lib/analysis-presentation";
import { formatDateTime, formatINR, RISK_META } from "@/lib/format";
import type { Transaction, TransactionAnalysis } from "@/types/financial";

export function PatternTrace({ selected, transactions, results, onSelect }: { selected: Transaction; transactions: Transaction[]; results: Record<string, TransactionAnalysis>; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const trace = buildPatternTrace(selected, transactions);
  if (!trace) return null;
  return <section className="trace-panel rounded-xl border border-brand/25 bg-brand/5">
    <button className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="rounded-lg bg-brand/10 p-2 text-brand"><GitBranch className="h-5 w-5" /></span>
      <span className="flex-1"><span className="block text-sm font-bold">Fraud Pattern Trace</span><span className="text-xs text-muted">{trace.matchingRecords} connected records · {open ? "Hide related activity" : "Trace related activity"}</span></span>
      <span className="font-mono text-brand">{open ? "−" : "+"}</span>
    </button>
    {open && <div className="border-t border-brand/15 px-4 pb-4 pt-3 animate-fade-in">
      <p className="mb-4 text-xs text-muted">Records linked to {selected.id}, in time order. Connections are observable patterns, not proof of fraud or travel.</p>
      <ol className="trace-timeline ml-2 space-y-3 border-l border-brand/30 pl-5">
        {trace.nodes.map((transaction, index) => {
          const analysis = results[transaction.id];
          const current = transaction.id === selected.id;
          return <li key={transaction.id} className="relative animate-fade-up" style={{ animationDelay: `${index * 55}ms` }}>
            <span className="absolute -left-[26px] top-4 h-2.5 w-2.5 rounded-full border-2 border-surface" style={{ background: analysis ? RISK_META[analysis.riskLevel].color : "#64748b" }} />
            {!current && <p className="mb-1 text-xs text-muted">{transactionRelationship(selected, transaction).join(" · ")}</p>}
            <button disabled={!analysis} onClick={() => onSelect(transaction.id)} className={`w-full rounded-xl border p-3 text-left transition hover:border-brand/60 disabled:cursor-default ${current ? "border-brand/40 bg-brand/5" : "border-line bg-surface"}`} aria-label={`Open analysis for ${transaction.id}`}>
              <span className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{transaction.merchant}</span><span className="font-bold tabular-nums">{formatINR(transaction.amount)}</span></span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted"><span>{formatDateTime(transaction.timestamp)}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{transaction.location}</span><span>{analysis ? `Existing score ${analysis.riskScore}/100` : "Not analysed"}</span>{current && <span className="text-brand">Selected record</span>}</span>
            </button>
          </li>;
        })}
      </ol>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-brand/15 pt-3"><span className="text-xs text-muted">Combined transaction value · {trace.nodes.length} displayed records</span><strong className="text-xl tabular-nums">{formatINR(trace.combinedValue)}</strong></div>
      <p className="mt-1 text-xs text-muted">This is transaction value, not confirmed loss.{trace.matchingRecords > trace.nodes.length ? " Showing the nearest eight related records plus the selected transaction." : ""}</p>
    </div>}
  </section>;
}
