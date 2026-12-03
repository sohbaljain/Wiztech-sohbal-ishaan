"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, Info, RefreshCw, Send, Sparkles, Trash2, User } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { useFinance } from "@/context/FinanceContext";
import { sendChatMessage, ApiError } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { RiskBadge } from "@/components/ui";
import type { ChatMessage, TransactionContextItem } from "@/types/financial";

const SUGGESTIONS = [
  "How can I identify a suspicious UPI request?",
  "What should I do if a transaction appears fraudulent?",
  "Why was my transaction flagged?",
  "How can I protect my online banking account?",
];

const CHAT_KEY = "finguard.chat.v1";
const MAX_CONTEXT = 50;

/** Renders **bold** and line breaks / bullet lines without injecting HTML. */
function Formatted({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => {
        const bullet = /^\s*[-*•]\s+/.test(line);
        const clean = line.replace(/^\s*[-*•]\s+/, "");
        const parts = clean.split(/(\*\*[^*]+\*\*)/g).map((p, j) =>
          p.startsWith("**") && p.endsWith("**") ? <strong key={j}>{p.slice(2, -2)}</strong> : <span key={j}>{p}</span>,
        );
        if (!line.trim()) return <div key={i} className="h-2" />;
        return bullet ? (
          <div key={i} className="flex gap-2 pl-1"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current opacity-60" /><p>{parts}</p></div>
        ) : <p key={i}>{parts}</p>;
      })}
    </>
  );
}

export default function AssistantPage() {
  const { transactions, results, selectedTransactionId, selectTransaction } = useFinance();
  const selected = transactions.find((transaction) => transaction.id === selectedTransactionId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; pending: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (selectedTransactionId) setInput(`Why was transaction ${selectedTransactionId} flagged, and what should I do next?`);
  }, [selectedTransactionId]);

  useEffect(() => {
    try { const raw = sessionStorage.getItem(CHAT_KEY); if (raw) setMessages(JSON.parse(raw)); } catch { /* ignore */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages)); }, [messages, loaded]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, loading, error]);

  const buildContext = (): TransactionContextItem[] => {
    // Include ordinary earlier records too: the backend needs them to explain the same scores.
    return transactions.slice(0, MAX_CONTEXT).map((t) => ({ transaction: t, analysis: results[t.id] }));
  };

  const send = async (text: string, history: ChatMessage[]) => {
    const msg = text.trim();
    if (!msg || loading) return;
    setError(null);
    setInput("");
    setMessages([...history, { role: "user", content: msg }]);
    setLoading(true);
    try {
      const res = await sendChatMessage(msg, history, buildContext());
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (err) {
      setError({ message: err instanceof ApiError ? err.message : "Something went wrong. Please try again.", pending: msg });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const retry = () => {
    if (!error) return;
    // remove the failed user message, then resend it with the same history
    const history = messages.slice(0, -1);
    send(error.pending, history);
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[560px] flex-col lg:h-[calc(100vh-5rem)]">
      <PageHeader
        eyebrow="AI financial safety assistant"
        title="Ask FinGuard"
        description="General financial safety guidance powered by Gemini. Not a guaranteed fraud determination or investment advice."
        actions={messages.length > 0 && (
          <button className="btn btn-ghost" onClick={() => { setMessages([]); setError(null); }} disabled={loading}><Trash2 className="h-4 w-4" /> Clear conversation</button>
        )}
      />

      {selected && <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-brand/30 bg-brand/5 p-3"><div className="flex-1"><p className="section-label">Selected transaction · {selected.id}</p><p className="mt-1 text-sm font-semibold">{selected.merchant} · {formatINR(selected.amount)}</p></div>{results[selected.id] && <RiskBadge level={results[selected.id].riskLevel} score={results[selected.id].riskScore} />}<button className="btn btn-ghost !px-2 !py-1 !text-xs" onClick={() => selectTransaction(null)}>Clear context</button></div>}
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-xs text-muted">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-brand" /></span>
          FinGuard assistant
          <span className="ml-auto flex items-center gap-1"><Info className="h-3.5 w-3.5" />{transactions.length ? `Shares ${Math.min(transactions.length, MAX_CONTEXT)} session transactions as context` : "No transaction context shared"}</span>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5" aria-live="polite">
          {messages.length === 0 && !loading && (
            <div className="mx-auto flex max-w-2xl flex-col items-center py-8 text-center animate-fade-up">
              <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand/20 to-brand-2/20 ring-1 ring-brand/30">
                <Sparkles className="h-7 w-7 text-brand" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">How can I help you stay safe?</h2>
              <p className="mt-2 text-sm text-muted">Ask about suspicious payments, scams, or why a transaction was flagged. Never share passwords, PINs, OTPs or account numbers.</p>
              <div className="mt-7 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s, i) => (
                  <button key={s} onClick={() => send(s, messages)} className="card card-hover p-4 text-left text-sm font-medium animate-fade-up" style={{ animationDelay: `${100 + i * 80}ms` }}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 animate-fade-up ${m.role === "user" ? "flex-row-reverse" : ""}`} style={{ animationDuration: ".35s" }}>
              <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${m.role === "user" ? "bg-brand-2/20 text-blue-300" : "bg-brand/15 text-brand"}`}>
                {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div className={`max-w-[80%] space-y-1 rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "rounded-tr-sm bg-brand-2/15 text-ink" : "rounded-tl-sm border border-line bg-white/[0.03]"}`}>
                {m.role === "assistant" ? <Formatted text={m.content} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 animate-fade-in">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-brand/15 text-brand"><Bot className="h-4 w-4" /></div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-line bg-white/[0.03] px-4 py-3.5" aria-label="Assistant is typing">
                {[0, 1, 2].map((d) => <span key={d} className="dot h-2 w-2 rounded-full bg-muted" style={{ animationDelay: `${d * 0.16}s` }} />)}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="mx-auto flex max-w-lg items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.07] px-4 py-3 text-sm animate-fade-in">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
              <span className="flex-1 text-rose-100">{error.message}</span>
              <button className="btn btn-ghost !py-1.5" onClick={retry}><RefreshCw className="h-3.5 w-3.5" /> Retry</button>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form className="border-t border-line p-4" onSubmit={(e) => { e.preventDefault(); send(input, messages); }}>
          {messages.length > 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {SUGGESTIONS.map((s) => (
                <button type="button" key={s} disabled={loading} onClick={() => send(s, messages)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-muted transition hover:border-brand/40 hover:text-ink disabled:opacity-50">{s}</button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              className="input max-h-36 min-h-[46px] flex-1 resize-none"
              rows={1}
              placeholder="Ask a financial safety question…"
              value={input}
              maxLength={1000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input, messages); } }}
              aria-label="Message"
            />
            <button type="submit" className="btn btn-primary h-[46px] w-[46px] !p-0" disabled={!input.trim() || loading} aria-label="Send message">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
