"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Bot, LayoutDashboard, ListChecks, ScanSearch } from "lucide-react";

/** ILLUSTRATIVE preview only — every value below is fictional and labelled as such. */
const BARS = [38, 52, 30, 71, 45, 88, 60];
const ROWS = [
  { m: "Grocery store", a: "₹2,340", l: "Low", c: "#34d399", s: 12 },
  { m: "Prize collect request", a: "₹49,999", l: "Critical", c: "#f43f5e", s: 91 },
  { m: "Utility bill", a: "₹1,850", l: "Low", c: "#34d399", s: 8 },
  { m: "Unknown UPI ID", a: "₹15,000", l: "High", c: "#fb923c", s: 72 },
];

export function DashboardPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState(14);
  const [y, setY] = useState(40);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTilt(0); setY(0); return; }
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (r.top - window.innerHeight * 0.15) / (window.innerHeight * 0.85)));
        setTilt(14 * (1 - p));
        setY(40 * (1 - p));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} className={`illustration dashboard-illustration relative mx-auto max-w-5xl ${tilt < 12 ? "preview-entered" : ""}`} style={{ perspective: "1600px" }} aria-label="Illustrative dashboard preview">
      <div className="absolute -inset-x-10 -bottom-10 top-10 rounded-[40px] bg-gradient-to-r from-brand/20 via-brand-2/20 to-brand/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#080d17] shadow-[0_50px_120px_-30px_rgba(0,0,0,.8)] transition-transform duration-100 will-change-transform"
        style={{ transform: `rotateX(${tilt}deg) translateY(${y}px)` }}>
        <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          <span className="ml-3 rounded-md bg-white/5 px-3 py-0.5 text-[0.65rem] text-muted">finguard / dashboard</span>
          <span className="ml-auto rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[0.65rem] font-semibold text-amber-200">Illustrative data</span>
        </div>
        <div className="flex">
          <div className="hidden w-44 shrink-0 space-y-1 border-r border-white/5 p-3 sm:block">
            {[[LayoutDashboard, "Overview"], [ListChecks, "Transactions"], [ScanSearch, "Fraud analysis"], [Bell, "Smart alerts"], [Bot, "AI assistant"]].map(([I, l], i) => {
              const Icon = I as React.ElementType;
              return <div key={l as string} className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.7rem] ${i === 0 ? "bg-brand/10 text-ink" : "text-muted"}`}><Icon className={`h-3.5 w-3.5 ${i === 0 ? "text-brand" : ""}`} />{l as string}</div>;
            })}
          </div>
          <div className="flex-1 space-y-3 p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["Analysed", "128", "#3b82f6"], ["Value", "₹4.2L", "#2ee6a6"], ["Flagged", "17", "#fbbf24"], ["High risk", "6", "#f43f5e"]].map(([l, v, c]) => (
                <div key={l} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <p className="text-[0.65rem] text-muted">{l}</p>
                  <p className="text-lg font-extrabold" style={{ color: c }}>{v}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-[1fr_1.6fr]">
              <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <svg viewBox="0 0 42 42" className="preview-ring h-20 w-20 -rotate-90">
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#34d399" strokeWidth="5" strokeDasharray="62 38" style={{ "--ring-dash": "62 38" } as React.CSSProperties} />
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#fbbf24" strokeWidth="5" strokeDasharray="18 82" style={{ "--ring-dash": "18 82" } as React.CSSProperties} strokeDashoffset="-62" />
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#fb923c" strokeWidth="5" strokeDasharray="12 88" style={{ "--ring-dash": "12 88" } as React.CSSProperties} strokeDashoffset="-80" />
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#f43f5e" strokeWidth="5" strokeDasharray="8 92" style={{ "--ring-dash": "8 92" } as React.CSSProperties} strokeDashoffset="-92" />
                </svg>
                <div className="space-y-1 text-[0.65rem] text-muted">
                  {[["#34d399", "Low"], ["#fbbf24", "Moderate"], ["#fb923c", "High"], ["#f43f5e", "Critical"]].map(([c, l]) => <p key={l} className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />{l}</p>)}
                </div>
              </div>
              <div className="flex h-28 items-end gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                {BARS.map((h, i) => (
                  <div key={i} className="preview-bar relative flex-1 overflow-hidden rounded-t bg-brand-2/60" style={{ height: `${h}%`, animationDelay: `${i * 75}ms` }}>
                    <div className="absolute inset-x-0 bottom-0 bg-rose-500/80" style={{ height: `${(i * 13) % 40}%` }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02]">
              {ROWS.map((r) => (
                <div key={r.m} className="flex items-center gap-3 border-b border-white/5 px-3 py-2 text-[0.7rem] last:border-0">
                  <span className="flex-1 font-semibold">{r.m}</span>
                  <span className="w-16 text-right tabular-nums">{r.a}</span>
                  <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-white/5 sm:block"><div className="h-full rounded-full" style={{ width: `${r.s}%`, background: r.c }} /></div>
                  <span className="w-14 text-right font-semibold" style={{ color: r.c }}>{r.l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
