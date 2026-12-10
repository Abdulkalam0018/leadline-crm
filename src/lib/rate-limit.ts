// Small in-memory limiter for logins, sign-ups, demo accounts and AI calls. It is per server
// instance, which is enough to slow down guessing and runaway scripts on a single deployment.
// For a cap across every instance, also set a monthly spend limit on the Anthropic key.

const WINDOW_MS = 15 * 60 * 1000;
const buckets = new Map<string, { count: number; resetAt: number }>();
let lastSweep = 0;

function sweep(now: number) {
  lastSweep = now;
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}

export function allowAttempt(key: string, max = 10, now = Date.now()): boolean {
  // Drop expired entries at most once a minute. Memory is bounded by the keys seen within one
  // window; a flood of new keys inside a window still grows the map until it expires.
  if (buckets.size > 5000 && now - lastSweep > 60_000) sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}

export function clearAttempts(key: string) {
  buckets.delete(key);
}

export function trackedKeys(): number {
  return buckets.size;
}
