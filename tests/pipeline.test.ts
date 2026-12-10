import { describe, expect, it } from "vitest";
import { summarize, totalsByStage } from "@/lib/pipeline";
import type { Stage } from "@/db/schema";

const d = (stage: Stage, value: number, when = "2026-06-05") => ({
  stage,
  valueMinor: value * 100,
  stageChangedAt: new Date(`${when}T12:00:00Z`),
});

describe("pipeline maths", () => {
  const deals = [
    d("lead", 1000),
    d("lead", 500),
    d("proposal", 4000),
    d("won", 3000, "2026-06-02"),
    d("won", 2000, "2026-05-20"),
    d("lost", 7000),
  ];

  it("totals each stage in order", () => {
    const t = totalsByStage(deals);
    expect(t.map((x) => x.stage)).toEqual(["lead", "qualified", "proposal", "won", "lost"]);
    expect(t[0]).toEqual({ stage: "lead", count: 2, valueMinor: 150000 });
    expect(t[1]).toEqual({ stage: "qualified", count: 0, valueMinor: 0 });
  });

  it("summarises open value, wins this month and win rate", () => {
    const s = summarize(deals, "2026-06", (x) => x.toISOString().slice(0, 7));
    expect(s.openCount).toBe(3);
    expect(s.openValueMinor).toBe(550000);
    expect(s.wonThisMonthMinor).toBe(300000);
    expect(s.wonThisMonthCount).toBe(1);
    expect(s.winRate).toBeCloseTo(2 / 3);
  });

  it("has no win rate before anything closes", () => {
    expect(summarize([d("lead", 1)], "2026-06", () => "2026-06").winRate).toBeNull();
  });
});

import { wonByWeek } from "@/lib/pipeline";

describe("wonByWeek", () => {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  it("buckets won deals into Monday-start weeks, oldest first", () => {
    // 2026-06-10 is a Wednesday, so the current week starts Monday 2026-06-08.
    const weeks = wonByWeek(
      [
        d("won", 1000, "2026-06-09"), // this week
        d("won", 500, "2026-06-08"), // this week (Monday)
        d("won", 700, "2026-06-07"), // last week (Sunday)
        d("won", 900, "2026-03-01"), // older than 12 weeks: ignored
        d("lost", 400, "2026-06-09"), // not won: ignored
        d("won", 300, "2026-06-11"), // after today: ignored
      ],
      "2026-06-10",
      iso,
    );
    expect(weeks).toHaveLength(12);
    expect(weeks[11]).toEqual({ weekStart: "2026-06-08", valueMinor: 150000 });
    expect(weeks[10]).toEqual({ weekStart: "2026-06-01", valueMinor: 70000 });
    expect(weeks[0].weekStart).toBe("2026-03-23");
    expect(weeks.reduce((s, w) => s + w.valueMinor, 0)).toBe(220000);
  });
});
