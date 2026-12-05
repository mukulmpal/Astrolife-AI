import { NextResponse } from "next/server";
import { createRequestId, monitor } from "@/lib/server-monitoring";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId("health");

  let dbCheck: { status: "ok" | "degraded" | "unconfigured"; latencyMs?: number } = {
    status: "unconfigured",
  };

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const dbStart = Date.now();
    try {
      const admin = createAdminClient();
      const { error } = await admin.from("profiles").select("id").limit(1);
      dbCheck = error
        ? { status: "degraded", latencyMs: Date.now() - dbStart }
        : { status: "ok", latencyMs: Date.now() - dbStart };
    } catch (err) {
      dbCheck = { status: "degraded", latencyMs: Date.now() - dbStart };
      monitor.warn("health.db_degraded", {
        requestId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const ok = dbCheck.status !== "degraded";
  if (ok) {
    monitor.info("health.ok", { requestId, dbStatus: dbCheck.status });
  }

  return NextResponse.json(
    {
      ok,
      requestId,
      service: "astrolife-ai",
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
      checks: {
        supabase: dbCheck,
      },
      timestamp: new Date().toISOString(),
    },
    { status: ok ? 200 : 503 }
  );
}

