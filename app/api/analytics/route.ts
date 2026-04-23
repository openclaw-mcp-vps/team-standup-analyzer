import { NextResponse } from "next/server";

import { analyzeTeamHealth, defaultDateRange } from "@/lib/analytics";
import { getStorageMode, listStandupEntries } from "@/lib/db";
import { standupQuerySchema } from "@/types/standup";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = standupQuerySchema.safeParse({
      teamId: searchParams.get("teamId") ?? "",
      days: searchParams.get("days") ?? "30"
    });

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query parameters." }, { status: 400 });
    }

    const { startDate, endDate } = defaultDateRange(parsed.data.days);
    const entries = await listStandupEntries(parsed.data.teamId, startDate, endDate);
    const analytics = analyzeTeamHealth(entries);

    return NextResponse.json({
      analytics,
      range: { startDate, endDate },
      storageMode: getStorageMode()
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to compute analytics."
      },
      { status: 500 }
    );
  }
}
