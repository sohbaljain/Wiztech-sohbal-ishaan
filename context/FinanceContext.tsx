"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { analyzeTransactions, ApiError } from "@/lib/api";
import { isReviewable } from "@/lib/analytics";
import type { Alert, Transaction, TransactionAnalysis } from "@/types/financial";

const STORAGE_KEY = "finguard.session.v1";

interface PersistedState {
  transactions: Transaction[];
  results: Record<string, TransactionAnalysis>;
  analyzedAt: string | null;
  analyzedIds: string[];
  reviewed: Record<string, boolean>;
  selectedTransactionId: string | null;
}

interface FinanceContextValue {
  transactions: Transaction[];
  /** analysis results keyed by transactionId */
  results: Record<string, TransactionAnalysis>;
  analyzedAt: string | null;
  alerts: Alert[];
  isAnalyzing: boolean;
  analysisError: string | null;
  /** true when transactions were added/removed after the last analysis */
  isStale: boolean;
  hydrated: boolean;
  addTransactions: (t: Transaction[]) => void;
  removeTransaction: (id: string) => void;
  clearTransactions: () => void;
  runAnalysis: () => Promise<boolean>;
  setReviewed: (alertId: string, reviewed: boolean) => void;
  clearAnalysisError: () => void;
  selectedTransactionId: string | null;
  selectTransaction: (id: string | null) => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const EMPTY: PersistedState = { transactions: [], results: {}, analyzedAt: null, analyzedIds: [], reviewed: {}, selectedTransactionId: null };

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const inflight = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
  }, [state, hydrated]);

  const addTransactions = useCallback((t: Transaction[]) => {
    setState((s) => {
      const existing = new Set(s.transactions.map((x) => x.id));
      const fresh = t.filter((x) => !existing.has(x.id));
      return { ...s, transactions: [...s.transactions, ...fresh] };
    });
  }, []);

  const removeTransaction = useCallback((id: string) => {
    setState((s) => {
      const results = { ...s.results };
      delete results[id];
      const reviewed = { ...s.reviewed };
      delete reviewed[`ALERT-${id}`];
      return {
        ...s,
        transactions: s.transactions.filter((x) => x.id !== id),
        results,
        reviewed,
        selectedTransactionId: s.selectedTransactionId === id ? null : s.selectedTransactionId,
        // Retain the analyzed snapshot so removal also marks remaining scores stale.
        analyzedIds: s.analyzedIds,
      };
    });
  }, []);

  const clearTransactions = useCallback(() => setState(EMPTY), []);

  const runAnalysis = useCallback(async () => {
    if (inflight.current) return false;
    const txns = state.transactions;
    if (txns.length === 0) {
      setAnalysisError("Add at least one transaction before running the analysis.");
      return false;
    }
    inflight.current = true;
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await analyzeTransactions(txns);
      const ids = new Set(txns.map((t) => t.id));
      const results: Record<string, TransactionAnalysis> = {};
      for (const r of res.results) if (ids.has(r.transactionId)) results[r.transactionId] = r;
      setState((s) => ({ ...s, results, analyzedAt: new Date().toISOString(), analyzedIds: txns.map((t) => t.id) }));
      return true;
    } catch (err) {
      setAnalysisError(err instanceof ApiError ? err.message : "Analysis failed unexpectedly. Please retry.");
      return false;
    } finally {
      inflight.current = false;
      setIsAnalyzing(false);
    }
  }, [state.transactions]);

  const setReviewed = useCallback((alertId: string, reviewed: boolean) => {
    setState((s) => ({ ...s, reviewed: { ...s.reviewed, [alertId]: reviewed } }));
  }, []);

  const alerts = useMemo<Alert[]>(() => {
    const byId = new Map(state.transactions.map((t) => [t.id, t]));
    return Object.values(state.results)
      .filter((r) => isReviewable(r) && byId.has(r.transactionId))
      .map((r) => {
        const t = byId.get(r.transactionId)!;
        const id = `ALERT-${r.transactionId}`;
        return {
          id,
          transactionId: r.transactionId,
          severity: r.riskLevel as Alert["severity"],
          amount: t.amount,
          merchant: t.merchant,
          reason: r.flags.length ? r.flags.join(" · ") : r.explanation,
          recommendation: r.recommendation,
          createdAt: state.analyzedAt ?? new Date().toISOString(),
          reviewed: !!state.reviewed[id],
        };
      })
      .sort((a, b) => (state.results[b.transactionId]?.riskScore ?? 0) - (state.results[a.transactionId]?.riskScore ?? 0));
  }, [state.results, state.transactions, state.analyzedAt, state.reviewed]);

  const isStale = useMemo(() => {
    if (!state.analyzedAt) return false;
    const a = new Set(state.analyzedIds);
    return a.size !== state.transactions.length || state.transactions.some((t) => !a.has(t.id));
  }, [state.analyzedAt, state.analyzedIds, state.transactions]);

  const value: FinanceContextValue = {
    selectedTransactionId: state.selectedTransactionId,
    selectTransaction: (id) => setState((previous) => ({ ...previous, selectedTransactionId: id })),
    transactions: state.transactions,
    results: state.results,
    analyzedAt: state.analyzedAt,
    alerts,
    isAnalyzing,
    analysisError,
    isStale,
    hydrated,
    addTransactions,
    removeTransaction,
    clearTransactions,
    runAnalysis,
    setReviewed,
    clearAnalysisError: () => setAnalysisError(null),
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}
