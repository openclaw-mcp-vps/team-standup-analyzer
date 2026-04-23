"use client";

import { useMemo, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type StandupFormProps = {
  teamId: string;
  onSubmitted?: () => void;
};

function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export function StandupForm({ teamId, onSubmitted }: StandupFormProps) {
  const [memberName, setMemberName] = useState("");
  const [attended, setAttended] = useState(true);
  const [blockersRaw, setBlockersRaw] = useState("");
  const [tasksPlanned, setTasksPlanned] = useState(3);
  const [tasksCompleted, setTasksCompleted] = useState(2);
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(todayDateString);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const blockers = useMemo(
    () =>
      blockersRaw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    [blockersRaw]
  );

  async function submitStandup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!memberName.trim()) {
      setFeedback({ type: "error", message: "Enter a team member name." });
      return;
    }

    if (tasksCompleted > tasksPlanned) {
      setFeedback({ type: "error", message: "Completed tasks cannot exceed planned tasks." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/standups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          teamId,
          memberName: memberName.trim(),
          date,
          attended,
          blockers,
          tasksPlanned,
          tasksCompleted,
          notes: notes.trim(),
          source: "manual"
        })
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Unable to save standup entry.");
      }

      setFeedback({ type: "success", message: "Standup entry saved." });
      setBlockersRaw("");
      setNotes("");
      onSubmitted?.();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to save standup entry."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Log Standup</CardTitle>
        <CardDescription>Capture daily updates from Slack, Teams, or manual input in one place.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={submitStandup}>
          <div className="grid gap-2">
            <Label htmlFor="memberName">Team member</Label>
            <Input
              id="memberName"
              value={memberName}
              onChange={(event) => setMemberName(event.target.value)}
              placeholder="e.g. Alex Chen"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="date">Standup date</Label>
              <Input id="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="attendance">Attendance</Label>
              <select
                id="attendance"
                value={attended ? "attended" : "missed"}
                onChange={(event) => setAttended(event.target.value === "attended")}
                className="h-10 rounded-md border border-slate-700 bg-slate-950/70 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-400/70"
              >
                <option value="attended">Attended</option>
                <option value="missed">Missed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="planned">Tasks planned</Label>
              <Input
                id="planned"
                type="number"
                min={0}
                max={50}
                value={tasksPlanned}
                onChange={(event) => setTasksPlanned(Number(event.target.value))}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="completed">Tasks completed</Label>
              <Input
                id="completed"
                type="number"
                min={0}
                max={50}
                value={tasksCompleted}
                onChange={(event) => setTasksCompleted(Number(event.target.value))}
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="blockers">Blockers (comma-separated)</Label>
            <Input
              id="blockers"
              value={blockersRaw}
              onChange={(event) => setBlockersRaw(event.target.value)}
              placeholder="CI timeouts, unclear API contract"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="notes">Standup notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add context on dependencies, risks, or help needed"
            />
          </div>

          {feedback ? (
            <p className={`text-sm ${feedback.type === "error" ? "text-rose-400" : "text-teal-300"}`}>{feedback.message}</p>
          ) : null}

          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save standup entry"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
