"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Database, Download, FileUp, ListChecks, PenLine, Plus, Search, Trash2, UploadCloud, X, XCircle } from "lucide-react";
import { AnalyseButton, ErrorBanner, PageHeader, EmptyState } from "@/components/ui";
import { TransactionTable } from "@/components/TransactionTable";
import { useFinance } from "@/context/FinanceContext";
import { CATEGORIES, PAYMENT_METHODS, type Transaction } from "@/types/financial";
import { newId, formatINR } from "@/lib/format";
import { parseTransactionsCsv, type CsvParseResult } from "@/lib/csv";
import { getSampleTransactions, SAMPLE_CSV } from "@/lib/sampleData";

type Tab = "manual" | "csv";

function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const EMPTY_FORM = { amount: "", timestamp: "", merchant: "", category: "", paymentMethod: "", location: "", description: "" };

function ManualEntry({ onAdd }: { onAdd: (t: Transaction) => void }) {
  const [f, setF] = useState({ ...EMPTY_FORM, timestamp: nowLocal() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: "" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const amount = Number(f.amount);
    if (!f.amount) errs.amount = "Enter an amount";
    else if (!isFinite(amount) || amount <= 0) errs.amount = "Amount must be greater than 0";
    else if (amount > 100_000_000) errs.amount = "Amount looks too large";
    if (!f.timestamp || isNaN(new Date(f.timestamp).getTime())) errs.timestamp = "Choose a valid date and time";
    if (!f.merchant.trim()) errs.merchant = "Enter a merchant or recipient";
    if (!f.category) errs.category = "Choose a category";
    if (!f.paymentMethod) errs.paymentMethod = "Choose a payment method";
    if (!f.location.trim()) errs.location = "Enter a location";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onAdd({
      id: newId(),
      amount: Math.round(amount * 100) / 100,
      timestamp: new Date(f.timestamp).toISOString(),
      merchant: f.merchant.trim(),
      category: f.category,
      paymentMethod: f.paymentMethod,
      location: f.location.trim(),
      ...(f.description.trim() ? { description: f.description.trim() } : {}),
    });
    setF({ ...EMPTY_FORM, timestamp: nowLocal() });
    setOk(true);
    setTimeout(() => setOk(false), 2200);
  };

  const err = (k: string) => errors[k] && <p className="mt-1 rounded-md bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-300" role="alert">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="amount">Amount (INR) *</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
          <input id="amount" className="input !pl-7" inputMode="decimal" type="number" min="0" step="0.01" placeholder="2,500" value={f.amount} onChange={set("amount")} aria-invalid={!!errors.amount} />
        </div>
        {err("amount")}
      </div>
      <div>
        <label className="label" htmlFor="timestamp">Date & time *</label>
        <input id="timestamp" className="input" type="datetime-local" value={f.timestamp} onChange={set("timestamp")} aria-invalid={!!errors.timestamp} />
        {err("timestamp")}
      </div>
      <div>
        <label className="label" htmlFor="merchant">Merchant or recipient *</label>
        <input id="merchant" className="input" placeholder="e.g. FreshKart Groceries" value={f.merchant} onChange={set("merchant")} maxLength={80} aria-invalid={!!errors.merchant} />
        {err("merchant")}
      </div>
      <div>
        <label className="label" htmlFor="location">Location *</label>
        <input id="location" className="input" placeholder="e.g. Mumbai, MH or Online" value={f.location} onChange={set("location")} maxLength={60} aria-invalid={!!errors.location} />
        {err("location")}
      </div>
      <div>
        <label className="label" htmlFor="category">Category *</label>
        <select id="category" className="input" value={f.category} onChange={set("category")} aria-invalid={!!errors.category}>
          <option value="">Select category</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        {err("category")}
      </div>
      <div>
        <span className="label">Payment method *</span>
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Payment method">
          {PAYMENT_METHODS.map((m) => (
            <button type="button" role="radio" aria-checked={f.paymentMethod === m} key={m}
              onClick={() => { setF({ ...f, paymentMethod: m }); setErrors({ ...errors, paymentMethod: "" }); }}
              className={`rounded-lg border px-2 py-2.5 text-xs font-semibold transition ${f.paymentMethod === m ? "border-brand/60 bg-brand/10 text-brand" : "border-line text-muted hover:border-white/25 hover:text-ink"}`}>
              {m}
            </button>
          ))}
        </div>
        {err("paymentMethod")}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="description">Description <span className="font-normal opacity-60">(optional)</span></label>
        <textarea id="description" className="input min-h-[72px] resize-y" placeholder="Any context — e.g. 'payment request received via SMS link'" value={f.description} onChange={set("description")} maxLength={300} />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-primary"><Plus className="h-4 w-4" /> Add transaction</button>
        {ok && <span className="flex items-center gap-1.5 text-sm text-emerald-300 animate-fade-in"><CheckCircle2 className="h-4 w-4" /> Transaction added</span>}
        <p className="ml-auto text-xs text-muted">Never enter card numbers, PINs, OTPs or account numbers.</p>
      </div>
    </form>
  );
}

function CsvUpload({ onAdd }: { onAdd: (t: Transaction[]) => void }) {
  const [drag, setDrag] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const [imported, setImported] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setImported(null);
    setFileName(file.name);
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      setParsed({ rows: [], fileError: "Please upload a .csv file." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setParsed({ rows: [], fileError: "File is larger than 2 MB. Please upload a smaller file." });
      return;
    }
    setParsed(parseTransactionsCsv(await file.text()));
  };

  const downloadSample = () => {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "finguard-sample-transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const valid = parsed?.rows.filter((r) => r.transaction) ?? [];
  const invalid = parsed?.rows.filter((r) => !r.transaction) ?? [];

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? "border-brand bg-brand/5" : "border-line hover:border-white/25 hover:bg-white/[0.02]"}`}
      >
        <UploadCloud className={`mb-3 h-9 w-9 transition ${drag ? "text-brand -translate-y-1" : "text-muted"}`} />
        <p className="font-semibold">Drop your CSV here, or <span className="text-brand">browse</span></p>
        <p className="mt-1 text-xs text-muted">Columns: amount, timestamp, merchant, category, paymentMethod, location, description (optional)</p>
        {fileName && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs"><FileUp className="h-3.5 w-3.5" />{fileName}</p>}
        <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost" onClick={downloadSample}><Download className="h-4 w-4" /> Download sample CSV</button>
      </div>

      {parsed?.fileError && <ErrorBanner message={parsed.fileError} onDismiss={() => { setParsed(null); setFileName(null); }} />}

      {imported !== null && (
        <p className="flex items-center gap-2 text-sm text-emerald-300 animate-fade-in"><CheckCircle2 className="h-4 w-4" /> Imported {imported} transaction{imported === 1 ? "" : "s"}.</p>
      )}

      {parsed && !parsed.fileError && parsed.rows.length > 0 && (
        <div className="animate-fade-up rounded-2xl border border-line">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <h3 className="font-bold">Import preview</h3>
            <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">{valid.length} valid</span>
            {invalid.length > 0 && <span className="rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-300">{invalid.length} with errors</span>}
            <div className="ml-auto flex gap-2">
              <button className="btn btn-ghost !py-1.5" onClick={() => { setParsed(null); setFileName(null); }}><X className="h-3.5 w-3.5" /> Cancel</button>
              <button className="btn btn-primary !py-1.5" disabled={!valid.length}
                onClick={() => { onAdd(valid.map((r) => r.transaction!)); setImported(valid.length); setParsed(null); setFileName(null); }}>
                Import {valid.length} valid row{valid.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
          <div className="max-h-80 overflow-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="sticky top-0 bg-surface">
                <tr className="text-left text-[0.7rem] uppercase tracking-wider text-muted">
                  <th className="px-4 py-2">Row</th><th className="px-4 py-2">Merchant</th><th className="px-4 py-2">Amount</th><th className="px-4 py-2">Method</th><th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {parsed.rows.map((r) => (
                  <tr key={r.row} className={`border-t border-line/60 ${r.errors.length ? "bg-rose-500/[0.04]" : ""}`}>
                    <td className="px-4 py-2 font-mono text-xs text-muted">{r.row}</td>
                    <td className="px-4 py-2">{r.raw.merchant || <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-2 tabular-nums">{r.transaction ? formatINR(r.transaction.amount) : r.raw.amount || "—"}</td>
                    <td className="px-4 py-2">{r.raw.paymentMethod || "—"}</td>
                    <td className="px-4 py-2">
                      {r.errors.length ? (
                        <span className="flex items-start gap-1.5 text-xs text-rose-300"><XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{r.errors.join("; ")}</span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  const { transactions, results, addTransactions, removeTransaction, clearTransactions, analysisError, clearAnalysisError, isStale } = useFinance();
  const [tab, setTab] = useState<Tab>("manual");
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("all");
  const [category, setCategory] = useState("all");
  const [risk, setRisk] = useState("all");

  const categories = useMemo(() => Array.from(new Set(transactions.map((t) => t.category))).sort(), [transactions]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...transactions]
      .filter((t) => !s || [t.id, t.merchant, t.location, t.description ?? "", t.category].some((v) => v.toLowerCase().includes(s)))
      .filter((t) => method === "all" || t.paymentMethod === method)
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => risk === "all" || (risk === "none" ? !results[t.id] : results[t.id]?.riskLevel === risk))
      .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp));
  }, [transactions, results, q, method, category, risk]);

  return (
    <>
      <PageHeader
        eyebrow="Transaction monitoring"
        title="Transactions"
        description="Add transactions manually or import a CSV, then run the AI analysis. Use fictional demo data only."
        actions={<AnalyseButton />}
      />
      {analysisError && <ErrorBanner message={analysisError} onDismiss={clearAnalysisError} />}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="card p-5 md:p-6">
          <div className="mb-5 flex gap-1 rounded-xl border border-line bg-white/[0.02] p-1">
            {([["manual", "Manual entry", PenLine], ["csv", "CSV upload", FileUp]] as const).map(([id, label, Icon]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-brand/15 text-brand ring-1 ring-brand/30" : "text-muted hover:text-ink"}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <div key={tab} className="animate-fade-in">
            {tab === "manual" ? <ManualEntry onAdd={(t) => addTransactions([t])} /> : <CsvUpload onAdd={addTransactions} />}
          </div>
        </section>

        <section className="card relative overflow-hidden p-6">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
          <Database className="mb-4 h-8 w-8 text-brand" />
          <h2 className="text-xl font-extrabold tracking-tight">Try the demo dataset</h2>
          <p className="mt-2 text-sm text-muted">Load 20 fictional transactions with ordinary historical purchases, an unusually large payment, rapid and duplicate payments, and suspicious overnight KYC/refund requests.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => addTransactions(getSampleTransactions())}><Database className="h-4 w-4" /> Load sample dataset</button>
            {transactions.length > 0 && <button className="btn btn-danger" onClick={() => { if (confirm("Remove all transactions and analysis results from this session?")) clearTransactions(); }}><Trash2 className="h-4 w-4" /> Clear all</button>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">In session</p><p className="text-2xl font-extrabold">{transactions.length}</p></div>
            <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Analysed</p><p className="text-2xl font-extrabold">{Object.keys(results).length}</p></div>
          </div>
          {isStale && <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Transactions changed since the last analysis. Run it again to update scores and historical comparisons.</p>}
        </section>
      </div>

      <section className="card mt-6">
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <h2 className="text-lg font-bold">All transactions <span className="text-sm font-medium text-muted">({filtered.length}{filtered.length !== transactions.length ? ` of ${transactions.length}` : ""})</span></h2>
          <div className="flex flex-1 flex-wrap gap-2 md:justify-end">
            <div className="relative min-w-[200px] flex-1 md:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="input !pl-9" placeholder="Search merchant, ID, location…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search transactions" />
            </div>
            <select className="input !w-auto" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Filter by payment method">
              <option value="all">All methods</option>
              {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
            <select className="input !w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select className="input !w-auto" value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Filter by risk">
              <option value="all">All risk levels</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="moderate">Moderate</option>
              <option value="low">Low</option>
              <option value="none">Not analysed</option>
            </select>
          </div>
        </div>
        {transactions.length === 0 ? (
          <EmptyState icon={ListChecks} title="No transactions yet" description="Add one manually, import a CSV, or load the fictional sample dataset to get started." />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Search} title="No matches" description="No transactions match your search or filters." action={<button className="btn btn-ghost" onClick={() => { setQ(""); setMethod("all"); setCategory("all"); setRisk("all"); }}>Reset filters</button>} />
        ) : (
          <TransactionTable rows={filtered} results={results} onRemove={removeTransaction} />
        )}
      </section>
    </>
  );
}
