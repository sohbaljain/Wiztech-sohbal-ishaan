"use client";

import { useEffect, useState } from "react";
import { formatINRCompact, formatINR } from "@/lib/format";

export interface DonutSlice { key: string; label: string; value: number; color: string }

export function DonutChart({ data, centerLabel, centerValue }: { data: DonutSlice[]; centerLabel: string; centerValue: string | number }) {
  const [shown, setShown] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const signature = data.map((slice) => `${slice.key}:${slice.value}`).join("|");
  useEffect(() => { setShown(false); const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true))); return () => cancelAnimationFrame(id); }, [signature]);
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 70, C = 2 * Math.PI * R, GAP = total > 0 && data.filter((d) => d.value > 0).length > 1 ? 4 : 0;
  let offset = 0;
  const hovered = data.find((d) => d.key === hover);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="18" />
          {total > 0 && data.map((d) => {
            if (!d.value) return null;
            const len = (d.value / total) * C;
            const dash = Math.max(0, len - GAP);
            const el = (
              <circle key={d.key} cx="90" cy="90" r={R} fill="none" stroke={d.color} strokeWidth={hover === d.key ? 22 : 18}
                strokeDasharray={`${shown ? dash : 0} ${C}`} strokeDashoffset={-offset}
                style={{ transition: "stroke-dasharray 1s cubic-bezier(.2,.7,.2,1), stroke-width .2s", cursor: "pointer" }}
                onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)} />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-extrabold tabular-nums">{hovered ? hovered.value : centerValue}</p>
            <p className="text-xs text-muted">{hovered ? hovered.label : centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {data.map((d) => (
          <li key={d.key} className={`flex items-center gap-3 rounded-lg px-2 py-1 text-sm transition ${hover === d.key ? "bg-white/[0.04]" : ""}`} onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 text-muted">{d.label}</span>
            <span className="font-semibold tabular-nums">{d.value}</span>
            <span className="w-10 text-right text-xs text-muted tabular-nums">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface ActivityPoint { key: string; label: string; total: number; flagged: number; count: number; flaggedCount: number }

export function ActivityChart({ data }: { data: ActivityPoint[] }) {
  const [shown, setShown] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const signature = data.map((point) => `${point.key}:${point.total}:${point.flagged}`).join("|");
  useEffect(() => { setShown(false); const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true))); return () => cancelAnimationFrame(id); }, [signature]);
  const max = Math.max(1, ...data.map((d) => d.total));
  const ticks = [1, 0.5, 0];

  return (
    <div className="relative">
      <div className="flex h-56 gap-2">
        <div className="flex flex-col justify-between pb-6 text-right text-[0.65rem] text-muted tabular-nums">
          {ticks.map((t) => <span key={t}>{formatINRCompact(max * t)}</span>)}
        </div>
        <div className="relative flex flex-1 items-end gap-1.5 border-l border-line pb-6 pl-2 sm:gap-3">
          {ticks.map((t) => <div key={t} className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-line" style={{ bottom: `calc(${t} * (100% - 1.5rem) + 1.5rem)` }} />)}
          {data.map((d, i) => {
            const h = (d.total / max) * 100;
            const fh = d.total ? (d.flagged / d.total) * 100 : 0;
            return (
              <div key={d.key} className="relative flex h-full flex-1 flex-col items-center justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <div className="relative w-full max-w-[44px] overflow-hidden rounded-t-md bg-brand-2/70 transition-[height] duration-1000 ease-out"
                  style={{ height: shown ? `${h}%` : "0%", transitionDelay: `${i * 60}ms`, opacity: hover === null || hover === i ? 1 : 0.45 }}>
                  <div className="absolute inset-x-0 bottom-0 bg-rose-500/90" style={{ height: `${fh}%` }} />
                </div>
                <span className="absolute -bottom-0.5 translate-y-full whitespace-nowrap pt-1 text-[0.65rem] text-muted">{d.label}</span>
                {hover === i && (
                  <div className="absolute bottom-full z-10 mb-2 w-44 rounded-xl border border-line bg-surface-2 p-3 text-xs shadow-xl animate-fade-in">
                    <p className="mb-1 font-semibold">{d.label}</p>
                    <p className="flex justify-between text-muted"><span>{d.count} txn{d.count === 1 ? "" : "s"}</span><span className="text-ink">{formatINR(d.total)}</span></p>
                    <p className="flex justify-between text-rose-300"><span>{d.flaggedCount} flagged</span><span>{formatINR(d.flagged)}</span></p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-2/70" /> Transaction value</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500/90" /> Flagged value</span>
      </div>
    </div>
  );
}
