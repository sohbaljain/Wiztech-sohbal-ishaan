"use client";
import { AlertTriangle, CheckCircle2, CreditCard, IndianRupee, ShieldCheck, Smartphone } from "lucide-react";

/** Decorative financial-security visual. Contains no real data. */
export function HeroVisual() {
  return (
    <div className="illustration radar-visual relative mx-auto aspect-square w-full max-w-[520px]" role="img" aria-label="Illustrative safety radar with fictional sample payments, not live banking activity" onPointerMove={(event) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty("--radar-x", `${(event.clientX - box.left - box.width / 2) / 45}px`);
      event.currentTarget.style.setProperty("--radar-y", `${(event.clientY - box.top - box.height / 2) / 45}px`);
    }} onPointerLeave={(event) => { event.currentTarget.style.setProperty("--radar-x", "0px"); event.currentTarget.style.setProperty("--radar-y", "0px"); }}>
      <div className="radar-sweep absolute inset-[6%] rounded-full" />
      <div className="radar-ring absolute inset-[22%] rounded-full border border-brand/40" />
      <div className="radar-ring absolute inset-[22%] rounded-full border border-brand/25" style={{ animationDelay: "1.8s" }} />
      <p className="illustration-caption absolute inset-x-0 bottom-0 text-center text-xs text-muted">Illustrative signals · fictional payments</p>
      {/* rings */}
      <div className="absolute inset-[6%] rounded-full border border-brand/10" />
      <div className="spin-slow absolute inset-[16%] rounded-full border border-dashed border-brand/25" />
      <div className="absolute inset-[28%] rounded-full border border-brand-2/20" />
      <div className="absolute inset-[30%] rounded-full bg-gradient-to-br from-brand/20 via-transparent to-brand-2/25 blur-2xl" />

      {/* orbit dots */}
      <div className="spin-slow absolute inset-[6%]" style={{ animationDuration: "28s" }}>
        <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_16px_4px_rgba(46,230,166,.6)]" />
        <span className="absolute bottom-[14%] left-[3%] h-2 w-2 rounded-full bg-brand-2 shadow-[0_0_14px_3px_rgba(59,130,246,.6)]" />
      </div>

      {/* shield core */}
      <div className="absolute inset-[34%] grid place-items-center">
        <span className="pulse-ring absolute inset-0 rounded-[32%] border border-brand/40" />
        <span className="pulse-ring absolute inset-0 rounded-[32%] border border-brand/30" style={{ animationDelay: "1.2s" }} />
        <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-[32%] border border-white/10 bg-gradient-to-br from-[#0f1c2e] to-[#071019] shadow-[0_30px_80px_-20px_rgba(46,230,166,.45)]">
          <div className="scan absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-brand/25 to-transparent" />
          <ShieldCheck className="h-1/2 w-1/2 text-brand" strokeWidth={1.4} />
        </div>
      </div>

      {/* floating cards */}
      <div className="radar-card radar-card-good absolute left-0 top-[14%] w-48 rounded-2xl border border-white/10 bg-[#0d1524]/85 p-3.5 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/15 text-brand"><Smartphone className="h-4 w-4" /></span>
          <div className="text-xs"><p className="font-semibold">UPI payment</p><p className="text-muted">Grocery store</p></div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs"><span className="flex items-center gap-1 text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />Routine sample</span><span className="font-bold">₹640</span></div>
      </div>

      <div className="radar-card radar-card-alert absolute right-0 top-[44%] w-52 rounded-2xl border border-rose-500/25 bg-[#1a0f17]/85 p-3.5 shadow-2xl backdrop-blur-md" style={{ animationDelay: "1.5s" }}>
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-500/15 text-rose-300"><AlertTriangle className="h-4 w-4" /></span>
          <div className="text-xs"><p className="font-semibold">Collect request</p><p className="text-muted">Unknown recipient</p></div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full w-[86%] rounded-full bg-rose-500" /></div>
        <p className="mt-1.5 text-[0.7rem] font-semibold text-rose-300">Flagged for review</p>
      </div>

      <div className="float absolute bottom-[6%] left-[10%] flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0d1524]/85 px-3.5 py-2.5 shadow-2xl backdrop-blur-md" style={{ animationDelay: "3s" }}>
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-2/15 text-blue-300"><CreditCard className="h-4 w-4" /></span>
        <span className="text-xs font-semibold">Pattern check</span>
        <span className="grid h-5 w-5 place-items-center rounded-full bg-amber-400/15 text-amber-300"><IndianRupee className="h-3 w-3" /></span>
      </div>
    </div>
  );
}
