import type { Stage } from "@/db/schema";

export const STAGE_INFO: Record<Stage, { label: string; hint: string; open: boolean }> = {
  lead: { label: "Lead", hint: "First contact, not yet qualified", open: true },
  qualified: { label: "Qualified", hint: "Real need and budget confirmed", open: true },
  proposal: { label: "Proposal", hint: "Quote or proposal sent", open: true },
  won: { label: "Won", hint: "Signed", open: false },
  lost: { label: "Lost", hint: "Did not go ahead", open: false },
};

export const OPEN_STAGES: Stage[] = ["lead", "qualified", "proposal"];

/** Tailwind class for each stage's colour dot; the same colours are used on every screen. */
export const STAGE_DOT: Record<Stage, string> = {
  lead: "bg-stage-lead",
  qualified: "bg-stage-qualified",
  proposal: "bg-stage-proposal",
  won: "bg-stage-won",
  lost: "bg-stage-lost",
};

type DealLike = { stage: Stage; valueMinor: number; stageChangedAt: Date };

export type StageTotal = { stage: Stage; count: number; valueMinor: number };

export function totalsByStage(deals: DealLike[]): StageTotal[] {
  const order: Stage[] = ["lead", "qualified", "proposal", "won", "lost"];
  return order.map((stage) => {
    const inStage = deals.filter((d) => d.stage === stage);
    return {
      stage,
      count: inStage.length,
      valueMinor: inStage.reduce((sum, d) => sum + d.valueMinor, 0),
    };
  });
}

export type PipelineSummary = {
  openCount: number;
  openValueMinor: number;
  wonThisMonthMinor: number;
  wonThisMonthCount: number;
  winRate: number | null; // won / (won + lost), all time; null when nothing has closed
};

/** `monthPrefix` is "YYYY-MM" for the user's current month. */
export function summarize(
  deals: DealLike[],
  monthPrefix: string,
  closedMonthOf: (d: Date) => string,
): PipelineSummary {
  const open = deals.filter((d) => STAGE_INFO[d.stage].open);
  const won = deals.filter((d) => d.stage === "won");
  const lost = deals.filter((d) => d.stage === "lost");
  const wonThisMonth = won.filter((d) => closedMonthOf(d.stageChangedAt) === monthPrefix);
  const closed = won.length + lost.length;
  return {
    openCount: open.length,
    openValueMinor: open.reduce((s, d) => s + d.valueMinor, 0),
    wonThisMonthMinor: wonThisMonth.reduce((s, d) => s + d.valueMinor, 0),
    wonThisMonthCount: wonThisMonth.length,
    winRate: closed === 0 ? null : won.length / closed,
  };
}

export type WeekTotal = { weekStart: string; valueMinor: number };

/**
 * Won value per week for the last `weeks` weeks, oldest first. Weeks start on Monday (UTC
 * calendar days); `todayIso` is the user's local date so the current week matches theirs.
 */
export function wonByWeek(
  deals: { stage: Stage; valueMinor: number; stageChangedAt: Date }[],
  todayIso: string,
  localDateOf: (d: Date) => string,
  weeks = 12,
): WeekTotal[] {
  const today = new Date(`${todayIso}T00:00:00Z`);
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7));
  const starts: string[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() - i * 7);
    starts.push(d.toISOString().slice(0, 10));
  }
  const totals = starts.map((weekStart) => ({ weekStart, valueMinor: 0 }));
  for (const deal of deals) {
    if (deal.stage !== "won") continue;
    const day = localDateOf(deal.stageChangedAt);
    for (let i = starts.length - 1; i >= 0; i--) {
      if (day >= starts[i]) {
        if (day <= todayIso) totals[i].valueMinor += deal.valueMinor;
        break;
      }
    }
  }
  return totals;
}
