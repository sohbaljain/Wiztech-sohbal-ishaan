import type { ApiErrorResponse } from "../../types/financial";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly retryable = false,
  ) { super(message); this.name = "ApiError"; }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

export function errorResponse(error: unknown): Response {
  // Never return/log raw provider responses, keys, request records or stack traces.
  const safe = error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR", "Unable to process the request. Please retry.", 500, true);
  const body: ApiErrorResponse = { error: { code: safe.code, message: safe.message, retryable: safe.retryable } };
  const response = jsonResponse(body, safe.status);
  if (safe.status === 429) response.headers.set("Retry-After", "60");
  return response;
}
