"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Brain, Gauge, Upload } from "lucide-react";

const STEPS = [
  { icon: Upload, title: "Import transactions", body: "Add a payment or upload a CSV of fictional records." },
  { icon: Brain, title: "Detect unusual patterns", body: "Rules and AI surface evidence worth checking." },
  { icon: Gauge, title: "Calculate risk", body: "Understand each fixed score from 0 to 100." },
  { icon: BellRing, title: "Generate alerts", body: "Review the concern and take a safe next step." },
];

export function Workflow() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } }, { threshold: 0.2 });
    observer.observe(ref.current); return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`workflow relative ${visible ? "is-visible" : ""}`}>
    <div aria-hidden="true" className="workflow-line"><span /></div>
    <ol className="relative grid gap-5 md:grid-cols-4 md:gap-6">{STEPS.map(({ icon: Icon, title, body }, index) => <li key={title} className="workflow-stage flex gap-4 md:block" style={{ transitionDelay: `${index * 130}ms` }}><div className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-brand/30 bg-surface text-brand shadow-lg"><Icon className="h-6 w-6" /></div><div className="pt-1 md:pt-5"><p className="font-mono text-xs text-brand">0{index + 1}</p><h3 className="mt-1 text-lg font-bold tracking-tight">{title}</h3><p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{body}</p></div></li>)}</ol>
  </div>;
}
