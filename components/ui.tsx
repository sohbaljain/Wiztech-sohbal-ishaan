"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, ScanSearch, ShieldCheck } from "lucide-react";
import { RISK_META } from "@/lib/format";
import type { RiskLevel } from "@/types/financial";
import { useFinance } from "@/context/FinanceContext";
import { useRouter } from "next/navigation";

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group" aria-label="FinGuard home">
      <span className={`relative grid place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-2 ${size === "sm" ? "h-8 w-8" : "h-9 w-9"}`}>
        <ShieldCheck className="h-5 w-5 text-[#03140d]" strokeWidth={2.4} />
      </span>
      <span className="text-lg font-extrabold tracking-tight">
        Fin<span className="text-brand">Guard</span>
      </span>
    </Link>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between animate-fade-up">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const m = RISK_META[level];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${m.bg} ${m.text} ${m.border}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
      {score !== undefined && <span className="opacity-70">· {score}</span>}
    </span>
  );
}

export function RiskBar({ score, level, height = 6 }: { score: number; level: RiskLevel; height?: number }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(score));
    return () => cancelAnimationFrame(id);
  }, [score]);
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/5" style={{ height }} role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
      <div className="bar-fill h-full rounded-full" style={{ width: `${w}%`, background: RISK_META[level].color }} />
    </div>
  );
}

export function useCountUp(target: number, duration = 900) {
  const [val, setVal] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = from.current;
    if (reduce || start === target) { setVal(target); from.current = target; return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setVal(start + (target - start) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = target; };
  }, [target, duration]);
  return val;
}

export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString("en-IN") }: { value: number; format?: (n: number) => string }) {
  const v = useCountUp(value);
  return <>{format(v)}</>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: React.ElementType; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center animate-fade-in">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white/[0.03]">
        <Icon className="h-6 w-6 text-muted" />
      </div>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Runs analysis via shared state; optionally navigates to /analysis on success. */
export function AnalyseButton({ navigate = true, className = "" }: { navigate?: boolean; className?: string }) {
  const { runAnalysis, isAnalyzing, transactions } = useFinance();
  const router = useRouter();
  return (
    <button
      className={`btn btn-primary ${className}`}
      disabled={isAnalyzing || transactions.length === 0}
      title={transactions.length === 0 ? "Add transactions first" : undefined}
      onClick={async () => {
        if (navigate) router.push("/analysis");
        await runAnalysis();
      }}
    >
      {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
      {isAnalyzing ? "Analysing…" : "Analyse transactions"}
    </button>
  );
}

export function ErrorBanner({ message, onRetry, onDismiss }: { message: string; onRetry?: () => void; onDismiss?: () => void }) {
  return (
    <div role="alert" className="mb-6 flex flex-col gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/[0.07] p-4 sm:flex-row sm:items-center animate-fade-in">
      <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
      <p className="flex-1 text-sm text-rose-100">{message}</p>
      <div className="flex gap-2">
        {onRetry && (
          <button className="btn btn-ghost !py-1.5" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        )}
        {onDismiss && (
          <button className="btn btn-ghost !py-1.5" onClick={onDismiss}>Dismiss</button>
        )}
      </div>
    </div>
  );
}

export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${visible ? "is-visible" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}
