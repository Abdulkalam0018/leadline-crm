import { describe, expect, it } from "vitest";
import { moneyLine, peopleWaiting } from "@/lib/headline";

describe("Today headline", () => {
  it("reads naturally for each count", () => {
    expect(peopleWaiting(0)).toBe("No one is waiting on you today.");
    expect(peopleWaiting(1)).toBe("One person is waiting on you.");
    expect(peopleWaiting(3)).toBe("Three people are waiting on you.");
    expect(peopleWaiting(14)).toBe("14 people are waiting on you.");
  });
  it("describes the money in play", () => {
    expect(moneyLine(0, "$0")).toBe("No open deals yet.");
    expect(moneyLine(1, "$2K")).toBe("$2K is in play across 1 open deal.");
    expect(moneyLine(4, "$12.5K")).toBe("$12.5K is in play across 4 open deals.");
  });
});
