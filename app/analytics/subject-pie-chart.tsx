"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface SubjectPieChartProps {
  data: {
    name: string;
    value: number;
    color: string;
  }[];
}

export function SubjectPieChart({ data }: SubjectPieChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          paddingAngle={5}
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => [`${value ?? 0}`, "Value"]}
          contentStyle={{
            borderRadius: "10px",
            border: "1px solid oklch(0.85 0.01 72 / 0.55)",
            boxShadow: "0 10px 30px -20px rgba(0,0,0,0.35)",
            backgroundColor: "oklch(0.98 0.006 85 / 0.95)",
            backdropFilter: "blur(8px)",
          }}
        />
        <Legend verticalAlign="bottom" height={36} />
      </PieChart>
    </ResponsiveContainer>
  );
}
