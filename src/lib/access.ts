import { createHash, timingSafeEqual } from "node:crypto";

// Real access control (as opposed to the fictional kind the site displays).
// Family devices carry a cookie set once by the provisioning link.

export const TERM_COOKIE = process.env.NODE_ENV === "production" ? "__Host-nds_term" : "nds_term";

export const termCookieValue = (key: string) => createHash("sha256").update(`term:${key}`).digest("hex");

export function safeEqual(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

/** null = no gate configured (local development only). */
export function terminalKey(): string | null {
  const k = process.env.NDS_TERMINAL_KEY;
  if (k) return k;
  if (process.env.NDS_ENV === "production") throw new Error("NDS_TERMINAL_KEY is required in production");
  return null;
}

export function parentAuthorized(header: string | null): boolean {
  const token = process.env.NDS_PARENT_TOKEN;
  if (!token || !header?.startsWith("Bearer ")) return false;
  return safeEqual(header.slice(7), token);
}

// Small fixed-window limiter, per instance. Enough to blunt guessing.
const hits = new Map<string, number[]>();
export function limited(bucket: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(bucket) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(bucket, list);
  return list.length > max;
}
