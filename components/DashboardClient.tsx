"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { BlockerTrends } from "@/components/BlockerTrends";
import { StandupForm } from "@/components/StandupForm";
import { TeamHealthChart } from "@/components/TeamHealthChart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { StandupEntry, TeamAnalytics } from "@/types/standup";

type ApiResponse = {
  entries: StandupEntry[];
};

type AnalyticsResponse = {
  analytics: TeamAnalytics;
};

const EMPTY_ANALYTICS: TeamAnalytics = {
  attendanceRate: 0,
  completionRate: 0,
  averageBlockersPerStandup: 0,
  burnoutRisk: "low",
  burnoutScore: 0,
  trend: "stable",
  totalStandups: 0,
  activeMembers: 0,
  insights: ["No standups logged yet."],
  dailyHealth: [],
  blockerFrequency: []
};

export function DashboardClient() {
  const [teamId, setTeamId] = useState("core-engineering");
  const [days, setDays] = useState(30);
  const [entries, setEntries] = useState<StandupEntry[]>([]);
  const [analytics, setAnalytics] = useState<TeamAnalytics>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [entriesResponse, analyticsResponse] = await Promise.all([
        fetch(`/api/standups?teamId=${encodeURIComponent(teamId)}&days=${days}`, { cache: "no-store" }),
        fetch(`/api/analytics?teamId=${encodeURIComponent(teamId)}&days=${days}`, { cache: "no-store" })
      ]);

      if (!entriesResponse.ok || !analyticsResponse.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      const entriesPayload = (await entriesResponse.json()) as ApiResponse;
      const analyticsPayload = (await analyticsResponse.json()) as AnalyticsResponse;

      setEntries(entriesPayload.entries);
      setAnalytics(analyticsPayload.analytics);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [teamId, days]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      void fetchData();
    }, 30000);

    return () => {
      clearInterval(intervalId);
    };
  }, [fetchData]);

  const riskVariant = useMemo(() => {
    if (analytics.burnoutRisk === "high") {
      return "danger" as const;
    }
    if (analytics.burnoutRisk === "medium") {
      return "warning" as const;
    }
    return "success" as const;
  }, [analytics.burnoutRisk]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Team Health Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">Track attendance, blockers, and execution trends before burnout becomes visible.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="grid gap-1 text-sm text-slate-300">
            Team ID
            <Input value={teamId} onChange={(event) => setTeamId(event.target.value)} className="w-52" />
          </label>
          <label className="grid gap-1 text-sm text-slate-300">
            Time window (days)
            <Input
              type="number"
              min={7}
              max={180}
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="w-36"
            />
          </label>
        </div>
      </div>

      {error ? <p className="text-sm text-rose-400">{error}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Attendance" value={`${analytics.attendanceRate}%`} />
        <StatCard label="Completion" value={`${analytics.completionRate}%`} />
        <StatCard label="Avg blockers" value={analytics.averageBlockersPerStandup.toFixed(2)} />
        <StatCard label="Active members" value={String(analytics.activeMembers)} />
        <StatCard
          label="Burnout risk"
          value={`${analytics.burnoutRisk} (${analytics.burnoutScore})`}
          badge={<Badge variant={riskVariant}>{analytics.burnoutRisk.toUpperCase()}</Badge>}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Attendance & Completion Trend</CardTitle>
            <CardDescription>Use this to spot execution drag before sprint outcomes slip.</CardDescription>
          </CardHeader>
          <CardContent>
            <TeamHealthChart data={analytics.dailyHealth} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Blockers</CardTitle>
            <CardDescription>Recurring blockers point to process debt and unclear ownership.</CardDescription>
          </CardHeader>
          <CardContent>
            <BlockerTrends data={analytics.blockerFrequency} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <StandupForm teamId={teamId} onSubmitted={fetchData} />

        <Card>
          <CardHeader>
            <CardTitle>Automated Insights</CardTitle>
            <CardDescription>Pattern detection blends completion, attendance, and blocker velocity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm">
              <span className="text-slate-400">Trend direction</span>
              <span className="font-semibold text-slate-100">{analytics.trend}</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-200">
              {analytics.insights.map((insight) => (
                <li key={insight} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  {insight}
                </li>
              ))}
            </ul>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
              <p className="mb-2 font-semibold text-slate-200">Slack/Teams ingestion payload</p>
              <pre className="overflow-x-auto whitespace-pre text-slate-400">{`POST /api/standups\n{\n  \"teamId\": \"core-engineering\",\n  \"memberName\": \"Alex Chen\",\n  \"date\": \"2026-04-23\",\n  \"attended\": true,\n  \"blockers\": [\"CI queue\"],\n  \"tasksPlanned\": 3,\n  \"tasksCompleted\": 2,\n  \"source\": \"slack\"\n}`}</pre>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Entries ({entries.length})</CardTitle>
          <CardDescription>Operational timeline of standups across the selected window.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-72 overflow-auto rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-900/90 text-slate-300">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Member</th>
                  <th className="px-3 py-2">Attendance</th>
                  <th className="px-3 py-2">Tasks</th>
                  <th className="px-3 py-2">Blockers</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t border-slate-800 text-slate-200">
                    <td className="px-3 py-2">{entry.date}</td>
                    <td className="px-3 py-2">{entry.memberName}</td>
                    <td className="px-3 py-2">{entry.attended ? "Attended" : "Missed"}</td>
                    <td className="px-3 py-2">
                      {entry.tasksCompleted}/{entry.tasksPlanned}
                    </td>
                    <td className="px-3 py-2">{entry.blockers.join(", ") || "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {loading ? <p className="text-sm text-slate-400">Refreshing analytics...</p> : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  badge
}: {
  label: string;
  value: string;
  badge?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-slate-400">{label}</p>
        <div className="mt-2 flex items-center gap-2">
          <p className="text-xl font-semibold text-slate-100">{value}</p>
          {badge}
        </div>
      </CardContent>
    </Card>
  );
}
