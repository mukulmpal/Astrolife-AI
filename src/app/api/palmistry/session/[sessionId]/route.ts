import { NextResponse } from "next/server";
import { getPalmistrySession } from "@/lib/palmistry/storage";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Login required." }, { status: 401 });
    }

    const { sessionId } = await params;

    if (!sessionId) {
      return NextResponse.json({ ok: false, error: "sessionId is required." }, { status: 400 });
    }

    const session = await getPalmistrySession({ sessionId, userId: user.id });

    return NextResponse.json({ ok: true, session });
  } catch (error) {
    console.error("Palmistry session fetch failed:", error);

    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Palmistry session fetch failed." },
      { status: 500 },
    );
  }
}
