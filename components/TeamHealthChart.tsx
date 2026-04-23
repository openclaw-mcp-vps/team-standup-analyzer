"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { DailyHealthPoint } from "@/types/standup";

type TeamHealthChartProps = {
  data: DailyHealthPoint[];
};

export function TeamHealthChart({ data }: TeamHealthChartProps) {
  return (
    <div className="h-72 w-full rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
          <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 12 }} />
          <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} domain={[0, 100]} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0f172a",
              border: "1px solid #334155",
              borderRadius: "0.5rem",
              color: "#e2e8f0"
            }}
          />
          <Line type="monotone" dataKey="attendanceRate" name="Attendance %" stroke="#2dd4bf" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="completionRate" name="Completion %" stroke="#f59e0b" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
