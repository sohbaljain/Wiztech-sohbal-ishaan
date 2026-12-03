"use client";

import { Trash2 } from "lucide-react";
import { formatDateTime, formatINR } from "@/lib/format";
import { RiskBadge } from "./ui";
import type { Transaction, TransactionAnalysis } from "@/types/financial";

export function TransactionTable({
  rows,
  results,
  onRemove,
  compact = false,
}: {
  rows: Transaction[];
  results: Record<string, TransactionAnalysis>;
  onRemove?: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-[0.7rem] uppercase tracking-wider text-muted">
            <th className="px-4 py-3 font-semibold">Reference</th>
            <th className="px-4 py-3 font-semibold">Merchant / recipient</th>
            {!compact && <th className="px-4 py-3 font-semibold">Category</th>}
            <th className="px-4 py-3 font-semibold">Method</th>
            {!compact && <th className="px-4 py-3 font-semibold">Location</th>}
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 text-right font-semibold">Amount</th>
            <th className="px-4 py-3 font-semibold">Risk</th>
            {onRemove && <th className="px-4 py-3"><span className="sr-only">Remove</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const r = results[t.id];
            return (
              <tr key={t.id} className="border-b border-line/60 transition-colors hover:bg-white/[0.02] animate-fade-in">
                <td className="px-4 py-3 font-mono text-xs text-muted">{t.id}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold">{t.merchant}</div>
                  {!compact && t.description && <div className="max-w-[220px] truncate text-xs text-muted">{t.description}</div>}
                </td>
                {!compact && <td className="px-4 py-3 text-muted">{t.category}</td>}
                <td className="px-4 py-3"><span className="rounded-md border border-line px-2 py-0.5 text-xs">{t.paymentMethod}</span></td>
                {!compact && <td className="px-4 py-3 text-muted">{t.location}</td>}
                <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(t.timestamp)}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(t.amount)}</td>
                <td className="px-4 py-3">{r ? <RiskBadge level={r.riskLevel} score={r.riskScore} /> : <span className="text-xs text-muted">Not analysed</span>}</td>
                {onRemove && (
                  <td className="px-4 py-3 text-right">
                    <button className="rounded-lg p-1.5 text-muted transition hover:bg-rose-500/10 hover:text-rose-300" onClick={() => onRemove(t.id)} aria-label={`Remove transaction ${t.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
