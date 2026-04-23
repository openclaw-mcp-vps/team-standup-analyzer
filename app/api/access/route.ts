import { NextResponse } from "next/server";
import { z } from "zod";

import { hasPaidAccess } from "@/lib/db";

const accessSchema = z.object({
  email: z.string().email()
});

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = accessSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }

    const canAccess = await hasPaidAccess(parsed.data.email);
    if (!canAccess) {
      return NextResponse.json(
        {
          error:
            "No completed purchase found for that email yet. If you just paid, wait up to one minute for the webhook sync, then retry."
        },
        { status: 403 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set("tsa_paid", "1", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to unlock dashboard."
      },
      { status: 500 }
    );
  }
}
