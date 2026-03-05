"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface OverviewDataPoint {
  name: string;
  total: number;
}

interface OverviewChartProps {
  data: OverviewDataPoint[];
}

export function OverviewChart({ data }: OverviewChartProps) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" vertical={false} />
        <XAxis
          dataKey="name"
          stroke="currentColor"
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="currentColor"
          className="text-muted-foreground"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}`}
        />
        <Tooltip
          cursor={{ fill: "oklch(0.85 0.04 42 / 0.2)" }}
          contentStyle={{
            borderRadius: "10px",
            border: "1px solid oklch(0.85 0.01 72 / 0.55)",
            boxShadow: "0 10px 30px -20px rgba(0,0,0,0.35)",
            backgroundColor: "oklch(0.98 0.006 85 / 0.95)",
            backdropFilter: "blur(8px)",
          }}
          formatter={(value) => [`${value ?? 0} min`, "Study"]}
        />
        <Bar dataKey="total" fill="var(--primary)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
