"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const config = { won: { label: "Won", color: "var(--chart-1)" } } satisfies ChartConfig;

export function RevenueChart({ weeks, currency }: { weeks: { weekStart: string; valueMinor: number }[]; currency: string }) {
  const data = weeks.map((w) => ({
    week: new Date(`${w.weekStart}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
    won: w.valueMinor / 100,
  }));
  const money = new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 });
  return (
    <ChartContainer config={config} className="aspect-auto h-44 w-full">
      <BarChart data={data} margin={{ left: 0, right: 0, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={24} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideIndicator formatter={(v) => <span className="font-semibold tabular">{money.format(Number(v))}</span>} labelFormatter={(l) => `Week of ${l}`} />}
        />
        <Bar dataKey="won" fill="var(--color-won)" radius={[5, 5, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
