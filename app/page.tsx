"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, Bot, Fingerprint, LayoutDashboard, ListChecks, MapPinOff, MessageSquareWarning, Moon, ScanSearch, Smartphone, TrendingUp } from "lucide-react";
import { Logo, Reveal } from "@/components/ui";
import { HeroVisual } from "@/components/landing/HeroVisual";
import { Workflow } from "@/components/landing/Workflow";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DashboardPreview } from "@/components/landing/DashboardPreview";

const NAV = [
  { href: "#problem", label: "The problem" },
  { href: "#how", label: "How it works" },
  { href: "#platform", label: "Platform" },
];

const PROBLEMS = [
  { icon: Smartphone, title: "Suspicious digital payments", body: "UPI collect requests disguised as refunds or prizes, and links that ask you to “approve” a payment to receive money." },
  { icon: TrendingUp, title: "Unusual spending patterns", body: "Sudden large transfers, bursts of repeated payments, or activity at hours and places that don’t match your normal behaviour." },
  { icon: MessageSquareWarning, title: "Unexpected payment requests", body: "Messages from unknown contacts urging immediate payment for KYC updates, deliveries, penalties or account “reactivation”." },
  { icon: Fingerprint, title: "Financial scams", body: "“Guaranteed return” investment schemes, impersonation of banks or officials, and pressure tactics designed to rush a decision." },
];

const FEATURES = [
  { icon: LayoutDashboard, title: "Analytics dashboard", body: "Risk distribution, activity trends and key metrics at a glance." },
  { icon: ListChecks, title: "Transaction monitoring", body: "Manual entry, CSV import, search and filters." },
  { icon: ScanSearch, title: "Risk analysis", body: "0–100 risk scores with flagged patterns and AI explanations." },
  { icon: Bell, title: "Smart alerts", body: "Severity-ranked alerts with recommended actions and review tracking." },
  { icon: Bot, title: "AI safety assistant", body: "Ask questions about scams, suspicious requests and flagged payments." },
];

export default function Landing() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <div className="relative overflow-x-clip">
      {/* ambient animated background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="blob left-[-10%] top-[-10%] h-[520px] w-[520px] bg-brand/20" />
        <div className="blob right-[-10%] top-[20%] h-[600px] w-[600px] bg-brand-2/20" style={{ animationDelay: "-6s", animationDuration: "22s" }} />
        <div className="blob bottom-[-20%] left-[30%] h-[500px] w-[500px] bg-emerald-500/10" style={{ animationDelay: "-12s", animationDuration: "26s" }} />
        <div className="grid-bg absolute inset-0" />
      </div>

      {/* nav */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-line bg-bg/75 backdrop-blur-xl" : ""}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
            {NAV.map((n) => <a key={n.href} href={n.href} className="text-sm font-medium text-muted transition hover:text-ink">{n.label}</a>)}
          </nav>
          <div className="flex items-center gap-2"><ThemeToggle /><Link href="/dashboard" className="btn btn-ghost !px-3 !py-2"><span className="hidden sm:inline">Open </span>dashboard</Link></div>
        </div>
      </header>

      {/* 1 — Hero */}
      <section className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-5 pb-16 pt-28 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/5 px-3 py-1.5 animate-fade-up">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" /> AI-powered financial safety
          </p>
          <h1 className="text-[2.6rem] font-black leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[4.6rem]">
            <span className="line-mask"><span>Spot fraud</span></span>
            <span className="line-mask"><span style={{ animationDelay: "120ms" }}>before it</span></span>
            <span className="line-mask"><span className="text-gradient" style={{ animationDelay: "240ms" }}>costs you.</span></span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg animate-fade-up" style={{ animationDelay: "650ms" }}>
            Understand unusual payments. See the risk, trace the pattern, and know what to check next.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/transactions" className="btn btn-primary !px-6 !py-3.5 !text-[0.95rem] animate-fade-up" style={{ animationDelay: "750ms" }}>
              <ScanSearch className="h-5 w-5" /> Analyse transactions
            </Link>
            <a href="#platform" className="btn btn-ghost !px-6 !py-3.5 !text-[0.95rem] animate-fade-up" style={{ animationDelay: "850ms" }}>
              Explore platform <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted animate-fade-up" style={{ animationDelay: "950ms" }}>
            <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-brand" />No bank credentials needed</span>
            <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-brand" />Works with CSV imports</span>
            <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-brand" />Explainable risk scores</span>
          </div>
        </div>
        <div className="animate-fade-in" style={{ animationDelay: "300ms", animationDuration: "1.2s" }}>
          <HeroVisual />
        </div>
      </section>

      {/* 2 — Problem */}
      <section id="problem" className="relative scroll-mt-20 border-t border-line/60 py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
            <Reveal>
              <p className="eyebrow mb-4">The problem</p>
              <h2 className="text-4xl font-black leading-[1.05] tracking-tight md:text-5xl">Fraud hides in<br />everyday payments.</h2>
              <p className="mt-6 max-w-md leading-relaxed text-muted">
                Digital payments are fast and convenient — and that speed is exactly what scammers rely on. A single tap on the wrong request can move money before anyone notices something was off.
              </p>
              <div className="mt-8 hidden gap-3 lg:grid">
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface/60 p-4">
                  <Moon className="h-5 w-5 text-amber-300" /><span className="text-sm">Late-night transfers to new recipients</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface/60 p-4">
                  <MapPinOff className="h-5 w-5 text-rose-300" /><span className="text-sm">Payments from unfamiliar locations</span>
                </div>
              </div>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2">
              {PROBLEMS.map(({ icon: Icon, title, body }, i) => (
                <Reveal key={title} delay={i * 100}>
                  <div className="card card-hover group h-full p-6">
                    <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl border border-line bg-gradient-to-br from-white/[0.06] to-transparent transition group-hover:border-brand/40">
                      <Icon className="h-6 w-6 text-brand" />
                    </div>
                    <h3 className="text-lg font-extrabold tracking-tight">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 — How it works */}
      <section id="how" className="relative scroll-mt-20 border-t border-line/60 py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <p className="eyebrow mb-4">How FinGuard works</p>
            <h2 className="text-4xl font-black leading-[1.05] tracking-tight md:text-5xl">From raw transactions to clear action.</h2>
          </Reveal>
          <Workflow />
        </div>
      </section>

      {/* 4 — Platform */}
      <section id="platform" className="relative scroll-mt-20 border-t border-line/60 py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <p className="eyebrow mb-4">Platform overview</p>
            <h2 className="text-4xl font-black leading-[1.05] tracking-tight md:text-5xl">One workspace for your financial safety.</h2>
            <p className="mt-5 text-muted">Monitor transactions, understand risk and act on alerts — with an AI assistant ready to explain what it all means.</p>
          </Reveal>
          <DashboardPreview />
          <p className="mt-6 text-center text-xs text-muted">Preview shown with illustrative, fictional data.</p>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={i * 80}>
                <div className="card card-hover h-full p-5">
                  <Icon className="mb-3 h-5 w-5 text-brand" />
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-16 flex flex-col items-center gap-4 text-center">
            <Link href="/dashboard" className="btn btn-primary !px-7 !py-4 !text-base">Open your safety workspace</Link>
            <p className="text-xs text-muted">Risk scores are indicators for review, not verified probabilities of fraud.</p>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-line/60 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-sm text-muted md:flex-row md:px-8">
          <Logo size="sm" />
          <p>FinGuard — Intelligent Financial Fraud Detection. Guidance only; contact your bank via official channels if you suspect fraud.</p>
        </div>
      </footer>
    </div>
  );
}
