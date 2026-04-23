import { NextResponse } from "next/server";

import { defaultDateRange } from "@/lib/analytics";
import { getStorageMode, listStandupEntries, saveStandupEntry } from "@/lib/db";
import { standupInputSchema, standupQuerySchema } from "@/types/standup";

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

    return NextResponse.json({
      entries,
      range: { startDate, endDate },
      storageMode: getStorageMode()
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to fetch standup entries."
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = standupInputSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid standup payload.",
          details: parsed.error.flatten()
        },
        { status: 400 }
      );
    }

    const entry = await saveStandupEntry(parsed.data);

    return NextResponse.json(
      {
        entry,
        message: "Standup recorded"
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to save standup entry."
      },
      { status: 500 }
    );
  }
}
