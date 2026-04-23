import { z } from "zod";

export const standupSourceSchema = z.enum(["manual", "slack", "teams"]);

export const standupInputSchema = z
  .object({
    teamId: z.string().trim().min(2).max(64),
    memberName: z.string().trim().min(2).max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    attended: z.boolean(),
    blockers: z.array(z.string().trim().min(1).max(120)).max(10),
    tasksPlanned: z.number().int().min(0).max(50),
    tasksCompleted: z.number().int().min(0).max(50),
    notes: z.string().trim().max(500).optional().default(""),
    source: standupSourceSchema.default("manual")
  })
  .refine((data) => data.tasksCompleted <= data.tasksPlanned, {
    message: "Tasks completed cannot exceed tasks planned",
    path: ["tasksCompleted"]
  });

export type StandupInput = z.infer<typeof standupInputSchema>;

export type StandupEntry = StandupInput & {
  id: string;
  createdAt: string;
};

export type BlockerFrequency = {
  blocker: string;
  count: number;
};

export type DailyHealthPoint = {
  date: string;
  attendanceRate: number;
  completionRate: number;
  blockerCount: number;
};

export type TeamAnalytics = {
  attendanceRate: number;
  completionRate: number;
  averageBlockersPerStandup: number;
  burnoutRisk: "low" | "medium" | "high";
  burnoutScore: number;
  trend: "improving" | "declining" | "stable";
  totalStandups: number;
  activeMembers: number;
  insights: string[];
  dailyHealth: DailyHealthPoint[];
  blockerFrequency: BlockerFrequency[];
};

export const standupQuerySchema = z.object({
  teamId: z.string().trim().min(2).max(64),
  days: z.coerce.number().int().min(1).max(180).default(30)
});
