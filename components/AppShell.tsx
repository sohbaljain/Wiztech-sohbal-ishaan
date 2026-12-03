"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, Bot, LayoutDashboard, ListChecks, Menu, ScanSearch, X, FlaskConical } from "lucide-react";
import { Logo } from "./ui";
import { useFinance } from "@/context/FinanceContext";
import { USE_MOCK } from "@/lib/config";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ListChecks },
  { href: "/analysis", label: "Fraud analysis", icon: ScanSearch },
  { href: "/alerts", label: "Smart alerts", icon: Bell },
  { href: "/assistant", label: "AI assistant", icon: Bot },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { alerts, isAnalyzing } = useFinance();
  const unreviewed = alerts.filter((a) => !a.reviewed).length;

  useEffect(() => setOpen(false), [pathname]);

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4" aria-label="Dashboard navigation">
      <div className="mb-8 px-2 pt-1"><Logo /></div>
      <p className="mb-2 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted/70">Workspace</p>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              active ? "bg-brand/10 text-ink" : "text-muted hover:bg-white/[0.04] hover:text-ink"
            }`}
          >
            <span className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand transition-all duration-300 ${active ? "opacity-100" : "opacity-0 scale-y-0"}`} />
            <Icon className={`h-[18px] w-[18px] transition-colors ${active ? "text-brand" : ""}`} />
            <span className="flex-1">{label}</span>
            {href === "/alerts" && unreviewed > 0 && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[0.7rem] font-bold text-rose-300">{unreviewed}</span>
            )}
            {href === "/analysis" && isAnalyzing && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}
          </Link>
        );
      })}
      <div className="mt-auto space-y-3">
        <ThemeToggle />
        {USE_MOCK && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
            <span><b>Mock mode on.</b> Results are illustrative placeholders, not real analysis.</span>
          </div>
        )}
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-white/[0.04] hover:text-ink">
          <ArrowLeft className="h-[18px] w-[18px]" /> Back to website
        </Link>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface/80 backdrop-blur-xl lg:block">{sidebar}</aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo size="sm" />
        <button className="btn btn-ghost !p-2" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface animate-fade-in">
            <button className="absolute right-3 top-4 btn btn-ghost !p-2" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="h-4 w-4" /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div key={pathname} className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10 animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
