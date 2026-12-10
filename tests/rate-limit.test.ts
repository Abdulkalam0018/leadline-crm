import { describe, expect, it } from "vitest";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";

describe("rate limit", () => {
  it("blocks after the limit and resets after the window", () => {
    const key = `t-${Math.random()}`;
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(allowAttempt(key, 3, t0)).toBe(true);
    expect(allowAttempt(key, 3, t0)).toBe(false);
    expect(allowAttempt(key, 3, t0 + 15 * 60 * 1000 + 1)).toBe(true);
    clearAttempts(key);
  });
});

describe("rate limit memory", () => {
  it("drops expired entries once many keys are tracked", async () => {
    const { allowAttempt, trackedKeys } = await import("@/lib/rate-limit");
    const t0 = 5_000_000;
    for (let i = 0; i < 5001; i++) allowAttempt(`sweep-${i}`, 1, t0);
    expect(trackedKeys()).toBeGreaterThan(5000);
    allowAttempt("after-window", 1, t0 + 16 * 60 * 1000);
    expect(trackedKeys()).toBeLessThan(10);
  });
});
