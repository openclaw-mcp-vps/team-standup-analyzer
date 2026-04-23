import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";

import type { BlockerFrequency, DailyHealthPoint, StandupEntry, TeamAnalytics } from "@/types/standup";

function safePercentage(numerator: number, denominator: number) {
  if (denominator <= 0) {
    return 0;
  }
  return Math.round((numerator / denominator) * 100);
}

function summarizePeriod(entries: StandupEntry[]) {
  const attendedCount = entries.filter((entry) => entry.attended).length;
  const totalPlanned = entries.reduce((sum, entry) => sum + entry.tasksPlanned, 0);
  const totalCompleted = entries.reduce((sum, entry) => sum + entry.tasksCompleted, 0);
  const totalBlockers = entries.reduce((sum, entry) => sum + entry.blockers.length, 0);

  return {
    attendedCount,
    totalPlanned,
    totalCompleted,
    totalBlockers,
    attendanceRate: safePercentage(attendedCount, entries.length),
    completionRate: safePercentage(totalCompleted, totalPlanned),
    averageBlockersPerStandup: Number((totalBlockers / Math.max(attendedCount, 1)).toFixed(2))
  };
}

function buildDailyHealth(entries: StandupEntry[]): DailyHealthPoint[] {
  const grouped = new Map<string, StandupEntry[]>();

  for (const entry of entries) {
    const list = grouped.get(entry.date) ?? [];
    list.push(entry);
    grouped.set(entry.date, list);
  }

  return [...grouped.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, dayEntries]) => {
      const attendedCount = dayEntries.filter((entry) => entry.attended).length;
      const blockers = dayEntries.reduce((sum, entry) => sum + entry.blockers.length, 0);
      const completed = dayEntries.reduce((sum, entry) => sum + entry.tasksCompleted, 0);
      const planned = dayEntries.reduce((sum, entry) => sum + entry.tasksPlanned, 0);

      return {
        date,
        attendanceRate: safePercentage(attendedCount, dayEntries.length),
        completionRate: safePercentage(completed, planned),
        blockerCount: blockers
      };
    });
}

function buildBlockerFrequency(entries: StandupEntry[]): BlockerFrequency[] {
  const frequency = new Map<string, number>();

  for (const entry of entries) {
    for (const blocker of entry.blockers) {
      const key = blocker.trim().toLowerCase();
      if (!key) {
        continue;
      }
      frequency.set(key, (frequency.get(key) ?? 0) + 1);
    }
  }

  return [...frequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([blocker, count]) => ({ blocker, count }));
}

function evaluateTrend(entries: StandupEntry[]): "improving" | "declining" | "stable" {
  if (entries.length < 8) {
    return "stable";
  }

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const midpoint = Math.floor(sorted.length / 2);
  const firstHalf = summarizePeriod(sorted.slice(0, midpoint));
  const secondHalf = summarizePeriod(sorted.slice(midpoint));

  const attendanceShift = secondHalf.attendanceRate - firstHalf.attendanceRate;
  const completionShift = secondHalf.completionRate - firstHalf.completionRate;
  const blockerShift = secondHalf.averageBlockersPerStandup - firstHalf.averageBlockersPerStandup;

  if (attendanceShift >= 8 && completionShift >= 8 && blockerShift <= 0) {
    return "improving";
  }

  if (attendanceShift <= -8 || completionShift <= -8 || blockerShift >= 0.6) {
    return "declining";
  }

  return "stable";
}

function calculateBurnoutScore(entries: StandupEntry[], dailyHealth: DailyHealthPoint[]): number {
  if (entries.length === 0) {
    return 0;
  }

  const now = new Date();
  const recentEntries = entries.filter((entry) => differenceInCalendarDays(now, parseISO(`${entry.date}T00:00:00Z`)) <= 7);
  const olderEntries = entries.filter((entry) => differenceInCalendarDays(now, parseISO(`${entry.date}T00:00:00Z`)) > 7);

  const recentSummary = summarizePeriod(recentEntries.length > 0 ? recentEntries : entries);
  const olderSummary = summarizePeriod(olderEntries.length > 0 ? olderEntries : entries);

  let score = 0;

  const attendanceDrop = olderSummary.attendanceRate - recentSummary.attendanceRate;
  const completionDrop = olderSummary.completionRate - recentSummary.completionRate;

  if (recentSummary.attendanceRate < 80) {
    score += 18;
  }
  if (recentSummary.completionRate < 70) {
    score += 20;
  }
  if (recentSummary.averageBlockersPerStandup > 1.3) {
    score += 20;
  }
  if (attendanceDrop > 10) {
    score += 18;
  }
  if (completionDrop > 12) {
    score += 16;
  }

  const lastFive = dailyHealth.slice(-5);
  const blockerRun = lastFive.filter((point) => point.blockerCount >= 3).length;
  if (blockerRun >= 3) {
    score += 12;
  }

  return Math.min(100, score);
}

function scoreToRisk(score: number): "low" | "medium" | "high" {
  if (score >= 60) {
    return "high";
  }

  if (score >= 35) {
    return "medium";
  }

  return "low";
}

function buildInsights(params: {
  analytics: ReturnType<typeof summarizePeriod>;
  dailyHealth: DailyHealthPoint[];
  blockerFrequency: BlockerFrequency[];
  burnoutRisk: "low" | "medium" | "high";
  trend: "improving" | "declining" | "stable";
}) {
  const { analytics, dailyHealth, blockerFrequency, burnoutRisk, trend } = params;
  const insights: string[] = [];

  if (burnoutRisk === "high") {
    insights.push("Burnout risk is high. Reduce sprint load, shorten standups, and schedule focused unblock sessions this week.");
  }

  if (analytics.attendanceRate < 85) {
    insights.push("Attendance is below the healthy threshold. Check calendar conflicts and rebalance standup timing across time zones.");
  }

  if (analytics.completionRate < 70) {
    insights.push("Completion rate is low relative to commitments. Tighten daily scope and split oversized tasks earlier in the sprint.");
  }

  if (blockerFrequency.length > 0 && blockerFrequency[0].count >= 3) {
    insights.push(`Most repeated blocker: "${blockerFrequency[0].blocker}". Assign a single owner and time-box a resolution plan.`);
  }

  const recentWindow = dailyHealth.slice(-7);
  const blockerHeavyDays = recentWindow.filter((point) => point.blockerCount >= 3).length;
  if (blockerHeavyDays >= 3) {
    insights.push("Blockers are clustering across multiple days. Add a recurring risk triage before standup to clear dependencies sooner.");
  }

  if (trend === "improving") {
    insights.push("Momentum is improving. Keep current process adjustments and capture what changed in your retrospective notes.");
  }

  if (trend === "declining") {
    insights.push("Trendline is declining. Inspect handoff bottlenecks and review whether workload exceeds available capacity.");
  }

  if (insights.length === 0) {
    insights.push("Team health is stable. Continue monitoring weekly and alert on sudden blocker spikes or attendance dips.");
  }

  return insights;
}

export function analyzeTeamHealth(entries: StandupEntry[]): TeamAnalytics {
  const sortedEntries = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  if (sortedEntries.length === 0) {
    return {
      attendanceRate: 0,
      completionRate: 0,
      averageBlockersPerStandup: 0,
      burnoutRisk: "low",
      burnoutScore: 0,
      trend: "stable",
      totalStandups: 0,
      activeMembers: 0,
      insights: ["No standups logged yet. Start with one week of entries to unlock trend analysis."],
      dailyHealth: [],
      blockerFrequency: []
    };
  }

  const summary = summarizePeriod(sortedEntries);
  const dailyHealth = buildDailyHealth(sortedEntries);
  const blockerFrequency = buildBlockerFrequency(sortedEntries);
  const trend = evaluateTrend(sortedEntries);
  const burnoutScore = calculateBurnoutScore(sortedEntries, dailyHealth);
  const burnoutRisk = scoreToRisk(burnoutScore);

  const uniqueMembers = new Set(sortedEntries.map((entry) => entry.memberName.trim().toLowerCase()));
  const insights = buildInsights({
    analytics: summary,
    dailyHealth,
    blockerFrequency,
    burnoutRisk,
    trend
  });

  return {
    attendanceRate: summary.attendanceRate,
    completionRate: summary.completionRate,
    averageBlockersPerStandup: summary.averageBlockersPerStandup,
    burnoutRisk,
    burnoutScore,
    trend,
    totalStandups: sortedEntries.length,
    activeMembers: uniqueMembers.size,
    insights,
    dailyHealth,
    blockerFrequency
  };
}

export function defaultDateRange(days: number) {
  const endDate = new Date();
  const startDate = subDays(endDate, days - 1);

  return {
    startDate: format(startDate, "yyyy-MM-dd"),
    endDate: format(endDate, "yyyy-MM-dd")
  };
}
