import { NextRequest, NextResponse } from "next/server";
import type { OutcomeFeedback, OutcomeRating } from "@/lib/report/prediction-validation";

const VALID_RATINGS = new Set<OutcomeRating>(["accurate", "partial", "inaccurate", "pending"]);

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<OutcomeFeedback>;

    if (!body.forecastId || typeof body.forecastId !== "string" || body.forecastId.trim().length === 0) {
      return NextResponse.json({ error: "forecastId is required" }, { status: 400 });
    }

    if (!body.rating || !VALID_RATINGS.has(body.rating)) {
      return NextResponse.json(
        { error: "rating must be one of: accurate, partial, inaccurate, pending" },
        { status: 400 }
      );
    }

    const sanitizedNotes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : undefined;

    const record: OutcomeFeedback = {
      forecastId: body.forecastId.trim().slice(0, 128),
      rating: body.rating,
      submittedAtIso: new Date().toISOString(),
      ...(sanitizedNotes ? { notes: sanitizedNotes } : {}),
    };

    return NextResponse.json({ ok: true, feedback: record }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
