import type { Transaction } from "@/types/financial";
import { newId } from "./format";

export interface CsvRowResult {
  row: number;
  transaction?: Transaction;
  errors: string[];
  raw: Record<string, string>;
}

export interface CsvParseResult {
  rows: CsvRowResult[];
  fileError?: string;
}

const REQUIRED = ["amount", "timestamp", "merchant", "category", "paymentMethod", "location"] as const;

/** Minimal RFC4180-ish parser: handles quoted fields, escaped quotes and CRLF. */
function parseLines(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) out.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) out.push(row);
  return out;
}

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s_-]/g, "");
const HEADER_MAP: Record<string, keyof Transaction> = {
  id: "id", amount: "amount", timestamp: "timestamp", datetime: "timestamp", date: "timestamp",
  merchant: "merchant", recipient: "merchant", category: "category",
  paymentmethod: "paymentMethod", method: "paymentMethod", location: "location", description: "description",
};

export function parseTransactionsCsv(text: string): CsvParseResult {
  const lines = parseLines(text.replace(/^﻿/, ""));
  if (lines.length === 0) return { rows: [], fileError: "The file is empty." };
  const headers = lines[0].map((h) => HEADER_MAP[norm(h)]);
  const missing = REQUIRED.filter((r) => !headers.includes(r));
  if (missing.length) {
    return { rows: [], fileError: `Missing required column(s): ${missing.join(", ")}. Download the sample CSV for the expected format.` };
  }
  if (lines.length === 1) return { rows: [], fileError: "The file has a header row but no transactions." };

  const rows = lines.slice(1).map((cells, idx): CsvRowResult => {
    const raw: Record<string, string> = {};
    headers.forEach((h, i) => { if (h) raw[h] = (cells[i] ?? "").trim(); });
    const errors: string[] = [];
    const amount = Number(raw.amount?.replace(/[₹,\s]/g, ""));
    if (!raw.amount) errors.push("amount is missing");
    else if (!isFinite(amount) || amount <= 0) errors.push(`amount "${raw.amount}" must be a positive number`);
    const d = new Date(raw.timestamp ?? "");
    if (!raw.timestamp) errors.push("timestamp is missing");
    else if (isNaN(d.getTime())) errors.push(`timestamp "${raw.timestamp}" is not a valid date`);
    for (const f of ["merchant", "category", "paymentMethod", "location"] as const) {
      if (!raw[f]) errors.push(`${f} is missing`);
    }
    const transaction: Transaction | undefined = errors.length
      ? undefined
      : {
          id: raw.id || newId(),
          amount,
          timestamp: d.toISOString(),
          merchant: raw.merchant,
          category: raw.category,
          paymentMethod: raw.paymentMethod,
          location: raw.location,
          ...(raw.description ? { description: raw.description } : {}),
        };
    return { row: idx + 2, transaction, errors, raw };
  });
  return { rows };
}
