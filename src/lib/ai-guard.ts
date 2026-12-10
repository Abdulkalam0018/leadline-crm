import "server-only";
import { allowAttempt } from "./rate-limit";

// A spend brake, not a fairness system. Per user: 30 calls per 15 minutes stops a runaway tab.
// Per server instance: AI_CALLS_PER_15_MIN (default 300) bounds what scripted accounts can spend.
// The real ceiling is the monthly spend limit on the Anthropic key (see docs/DEPLOY.md).
const INSTANCE_AI_LIMIT = Number(process.env.AI_CALLS_PER_15_MIN) || 300;

/** Returns a message to show when the call should not go ahead, or null when it may. */
export function aiGuard(userId: string): string | null {
  if (!allowAttempt(`ai:${userId}`, 30)) {
    return "You've used the AI a lot in the last few minutes. Try again shortly.";
  }
  if (!allowAttempt("ai:instance", INSTANCE_AI_LIMIT)) {
    return "The AI features are busy right now. Try again within 15 minutes.";
  }
  return null;
}
