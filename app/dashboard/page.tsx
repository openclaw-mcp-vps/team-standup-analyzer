import type { Metadata } from "next";
import { cookies } from "next/headers";

import { AccessGate } from "@/components/AccessGate";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard | Team Standup Analyzer",
  description: "Track standup health metrics, blocker trends, and burnout risk patterns for your engineering team.",
  robots: {
    index: false,
    follow: false
  }
};

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const hasPaidAccess = cookieStore.get("tsa_paid")?.value === "1";

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">{hasPaidAccess ? <DashboardClient /> : <AccessGate />}</div>
    </main>
  );
}
