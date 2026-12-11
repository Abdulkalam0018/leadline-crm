"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatMoney, formatMoneyCompact } from "@/lib/money";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const config = { won: { label: "Won", color: "var(--chart-1)" } } satisfies ChartConfig;

export function RevenueChart({ weeks, currency }: { weeks: { weekStart: string; valueMinor: number }[]; currency: string }) {
  const data = weeks.map((w) => ({
    week: new Date(`${w.weekStart}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
    won: w.valueMinor / 100,
  }));

  return (
    <ChartContainer config={config} className="aspect-auto h-44 w-full">
      <BarChart accessibilityLayer title="Revenue won each week" data={data} margin={{ left: 0, right: 0, top: 8 }}>
        <CartesianGrid vertical={false} />
        <YAxis width={48} tickCount={3} tickLine={false} axisLine={false} tickFormatter={(n) => formatMoneyCompact(n * 100, currency)} />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={24} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideIndicator formatter={(v) => <span className="font-semibold tabular">{formatMoney(Math.round(Number(v) * 100), currency)}</span>} labelFormatter={(l) => `Week of ${l}`} />}
        />
        <Bar isAnimationActive={false} dataKey="won" fill="var(--color-won)" radius={[5, 5, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
