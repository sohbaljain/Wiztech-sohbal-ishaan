"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Brain, Gauge, Upload } from "lucide-react";

const STEPS = [
  { icon: Upload, title: "Enter or upload transactions", body: "Add transactions one by one or import a CSV. Amount, time, merchant, method and location — nothing sensitive." },
  { icon: Brain, title: "AI analyses suspicious patterns", body: "The engine looks for unusual amounts, odd hours, repeated requests, unknown recipients and scam-like descriptions." },
  { icon: Gauge, title: "Each transaction gets a risk score", body: "A 0–100 score and a clear level — low, moderate, high or critical — with a plain-language explanation." },
  { icon: BellRing, title: "FinGuard generates actionable alerts", body: "Flagged transactions become alerts with a recommended safety action you can review and track." },
];

export function Workflow() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(-1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setProgress(1); setVisible(STEPS.length - 1); return; }
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height * 0.85)));
        setProgress(p);
        setVisible(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length + 0.15) - (p === 0 ? 1 : 0)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} className="relative mx-auto max-w-3xl">
      {/* connecting line */}
      <div className="absolute bottom-8 left-7 top-8 w-px bg-line md:left-1/2" />
      <div className="absolute left-7 top-8 w-px origin-top bg-gradient-to-b from-brand via-brand-2 to-brand md:left-1/2" style={{ height: `calc((100% - 4rem) * ${progress})`, boxShadow: "0 0 12px rgba(46,230,166,.6)" }} />

      <ol className="space-y-10 md:space-y-16">
        {STEPS.map(({ icon: Icon, title, body }, i) => {
          const on = i <= visible;
          const right = i % 2 === 1;
          return (
            <li key={title} className={`relative flex items-start gap-6 md:gap-0 ${right ? "md:flex-row-reverse" : ""}`}>
              <div className={`hidden flex-1 md:block`} />
              <div className={`relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border transition-all duration-500 ${on ? "border-brand/60 bg-[#0b1b19] text-brand shadow-[0_0_30px_-5px_rgba(46,230,166,.6)]" : "border-line bg-surface text-muted"}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div className={`flex-1 transition-all duration-700 ${on ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} ${right ? "md:pr-10 md:text-right" : "md:pl-10"}`}>
                <p className="font-mono text-xs text-brand">STEP 0{i + 1}</p>
                <h3 className="mt-1 text-xl font-extrabold tracking-tight md:text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
