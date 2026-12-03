/** Fictional demonstration records shared with the tested backend. */
import dataset from "../data/demo-transactions.json";
import type { Transaction } from "@/types/financial";

export function getSampleTransactions(): Transaction[] {
  return dataset.transactions.map((transaction) => ({ ...transaction }));
}

const columns = ["id", "amount", "timestamp", "merchant", "category", "paymentMethod", "location", "description"] as const;
const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
export const SAMPLE_CSV = [columns.join(","), ...dataset.transactions.map((transaction) => columns.map((column) => cell(transaction[column])).join(","))].join("\n") + "\n";
