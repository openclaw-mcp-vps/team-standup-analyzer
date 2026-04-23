"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { BlockerFrequency } from "@/types/standup";

type BlockerTrendsProps = {
  data: BlockerFrequency[];
};

export function BlockerTrends({ data }: BlockerTrendsProps) {
  return (
    <div className="h-72 w-full rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 6, right: 6, bottom: 6, left: 24 }}>
          <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
          <XAxis type="number" stroke="#94a3b8" tick={{ fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="blocker"
            stroke="#94a3b8"
            width={120}
            tick={{ fontSize: 11 }}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: "#111827" }}
            contentStyle={{
              backgroundColor: "#0f172a",
              border: "1px solid #334155",
              borderRadius: "0.5rem",
              color: "#e2e8f0"
            }}
          />
          <Bar dataKey="count" fill="#f97316" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
