import "server-only";
import { headers } from "next/headers";

/**
 * The caller's IP as reported by the hosting proxy, or "unknown". Vercel overwrites
 * X-Forwarded-For, so this is trustworthy there. On hosts that pass a client-supplied value
 * through, per-IP limits can be dodged; the per-email and all-traffic limits still apply.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
