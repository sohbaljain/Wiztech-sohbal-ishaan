import type { ChatMessage, ChatRequest, Transaction } from "../../types/financial";
import { ApiError } from "./errors";

export const MAX_TRANSACTIONS = 50;
export const MAX_BODY_BYTES = 128 * 1024;

function invalid(message: string): never { throw new ApiError("INVALID_INPUT", message, 400); }
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    invalid(`${field} must be a non-empty string of at most ${max} characters.`);
  }
  return value;
}

function validTimestamp(value: string): boolean {
  // Explicit timezone makes scoring identical on all hosts; reject normalized impossible dates.
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return false;
  const [, year, month, day, hour, minute, second, zone, , offsetHour, offsetMinute] = match;
  const y = Number(year), m = Number(month), d = Number(day);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const oh = Number(offsetHour ?? 0), om = Number(offsetMinute ?? 0);
  return y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= days && Number(hour) < 24 && Number(minute) < 60 && Number(second) < 60 &&
    (zone === "Z" || (oh <= 14 && om < 60 && (oh !== 14 || om === 0))) && Number.isFinite(Date.parse(value));
}

export function validateTransactions(value: unknown, allowEmpty = false): Transaction[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0) || value.length > MAX_TRANSACTIONS) {
    invalid(`transactions must contain ${allowEmpty ? "0" : "1"}–${MAX_TRANSACTIONS} records.`);
  }
  const ids = new Set<string>();
  return value.map((item: unknown, index: number) => {
    if (!isRecord(item)) invalid(`transactions[${index}] must be an object.`);
    const field = (name: string) => `transactions[${index}].${name}`;
    const id = requiredText(item.id, field("id"), 100);
    if (ids.has(id.trim())) invalid(`transactions[${index}].id is duplicated.`);
    ids.add(id.trim());
    if (typeof item.amount !== "number" || !Number.isFinite(item.amount) || item.amount <= 0 || item.amount > 10_000_000_000 ||
      Math.abs(item.amount * 100 - Math.round(item.amount * 100)) > 0.0001) {
      invalid(`${field("amount")} must be a positive INR amount, at most 10,000,000,000, with up to two decimal places.`);
    }
    const timestamp = requiredText(item.timestamp, field("timestamp"), 40);
    if (!validTimestamp(timestamp)) invalid(`${field("timestamp")} must be a valid ISO timestamp with seconds and a timezone (Z or ±HH:MM).`);
    const result: Transaction = {
      id, amount: item.amount, timestamp,
      merchant: requiredText(item.merchant, field("merchant"), 160),
      category: requiredText(item.category, field("category"), 80),
      paymentMethod: requiredText(item.paymentMethod, field("paymentMethod"), 80),
      location: requiredText(item.location, field("location"), 160),
    };
    if (item.description !== undefined) {
      if (typeof item.description !== "string" || item.description.length > 1000) invalid(`${field("description")} must be a string of at most 1000 characters.`);
      result.description = item.description;
    }
    return result;
  });
}

export function validateAnalyzeRequest(value: unknown): Transaction[] {
  if (!isRecord(value)) invalid("Request must be a JSON object.");
  return validateTransactions(value.transactions);
}

export function validateChatRequest(value: unknown): ChatRequest {
  if (!isRecord(value)) invalid("Request must be a JSON object.");
  const message = requiredText(value.message, "message", 2000);
  const history = value.history ?? [];
  if (!Array.isArray(history) || history.length > 12) invalid("history must contain at most 12 user/assistant messages.");
  const parsedHistory = history.map((entry: unknown, index: number): ChatMessage => {
    if (!isRecord(entry) || (entry.role !== "user" && entry.role !== "assistant")) invalid(`history[${index}].role must be user or assistant.`);
    return { role: entry.role, content: requiredText(entry.content, `history[${index}].content`, 2000) };
  });
  if (parsedHistory.reduce((sum, entry) => sum + entry.content.length, 0) > 12_000) invalid("Combined history exceeds 12,000 characters.");
  return { message, history: parsedHistory, transactionContext: validateTransactions(value.transactionContext ?? [], true) };
}

export async function readJsonBody(request: Request): Promise<unknown> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Send Content-Type: application/json.", 415);
  }
  const length = request.headers.get("content-length");
  if (length && Number(length) > MAX_BODY_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE", "Request exceeds 128 KiB.", 413);
  if (!request.body) invalid("Request body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new ApiError("PAYLOAD_TOO_LARGE", "Request exceeds 128 KiB.", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown; }
  catch { throw new ApiError("INVALID_JSON", "Request body must be valid UTF-8 JSON.", 400); }
}
