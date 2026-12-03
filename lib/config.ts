/**
 * Single switch for mock mode.
 * Set NEXT_PUBLIC_USE_MOCK=true in .env.local to preview the UI without the backend.
 * Leave it unset (or false) for the live demonstration so the real backend is used.
 */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

/**
 * Base URL of the backend. Empty string = same origin (Next.js route handlers at /api/*).
 * Set NEXT_PUBLIC_API_BASE_URL=http://localhost:5000 if the backend runs separately.
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

export const REQUEST_TIMEOUT_MS = 120_000;
