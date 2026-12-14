import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  runBirthTimeRectification,
  type BTRInput,
  type BTRResult,
} from "@/lib/astro-engine/birth-rectification-engine";
import { resolveChartLocation } from "@/lib/astro-engine/calculations";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { fail, isRecord, ok, readJsonWithLimit, type ValidationResult } from "@/lib/validation/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface BTRResponse {
  success: boolean;
  error?: string;
  result?: BTRResult;
}

function ianaToOffsetHours(timezone: string | null, dob: string, tob: string): number {
  if (!timezone) return 5.5;
  try {
    const safeTime = tob.length === 5 ? `${tob}:00` : tob;
    const date = new Date(`${dob || "2000-01-01"}T${safeTime || "12:00:00"}Z`);
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "shortOffset",
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "";
    const match = tzPart.match(/GMT([+-])(\d+)(?::(\d+))?/);
    if (!match) return 5.5;
    const sign = match[1] === "+" ? 1 : -1;
    const hours = parseInt(match[2], 10);
    const mins = match[3] ? parseInt(match[3], 10) : 0;
    return sign * (hours + mins / 60);
  } catch {
    return 5.5;
  }
}

async function resolveCityCoordinatesIfNeeded(input: BTRInput): Promise<BTRInput> {
  if (
    typeof input.lat === "number" &&
    Number.isFinite(input.lat) &&
    typeof input.lon === "number" &&
    Number.isFinite(input.lon)
  ) {
    return input;
  }

  try {
    const coords = resolveChartLocation(input.city, input.lat, input.lon, input.tz);
    return { ...input, lat: coords.lat, lon: coords.lon, tz: coords.tz };
  } catch {
    // Fall back to Supabase cities lookup when city is outside the static 31-city table
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      `City "${input.city}" was not found in the static directory. Please choose a city from the autocomplete dropdown.`
    );
  }

  const cityQuery = input.city.split(",")[0].trim();
  if (cityQuery.length < 2) {
    throw new Error("Please enter a valid birth city name.");
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data, error } = await supabase
    .from("cities")
    .select("name,latitude,longitude,timezone,country_code,population")
    .or(`name.ilike.${cityQuery}%,ascii_name.ilike.${cityQuery}%`)
    .order("population", { ascending: false })
    .limit(10);

  if (error || !data || data.length === 0) {
    throw new Error(
      `City "${input.city}" could not be found. Please pick a city from the suggestions dropdown.`
    );
  }

  const lowerQuery = cityQuery.toLowerCase();
  const bestMatch =
    data.find((c) => c.name.toLowerCase() === lowerQuery && c.country_code === "IN") ??
    data.find((c) => c.name.toLowerCase() === lowerQuery) ??
    data.find((c) => c.country_code === "IN") ??
    data[0];

  const tz =
    typeof input.tz === "number" && Number.isFinite(input.tz)
      ? input.tz
      : ianaToOffsetHours(bestMatch.timezone, input.dateRange.startDate, input.timeRange.startTime);

  return {
    ...input,
    lat: bestMatch.latitude,
    lon: bestMatch.longitude,
    tz,
  };
}

function validateBTRBody(value: unknown): ValidationResult<BTRInput> {
  if (!isRecord(value)) return fail("Rectification payload must be an object.");
  const issues: string[] = [];

  if (typeof value.city !== "string" || !value.city.trim()) {
    issues.push("city is required.");
  }

  if (!isRecord(value.dateRange)) {
    issues.push("dateRange object is required.");
  } else {
    if (typeof value.dateRange.startDate !== "string") issues.push("dateRange.startDate is required.");
    if (typeof value.dateRange.endDate !== "string") issues.push("dateRange.endDate is required.");
  }

  if (!isRecord(value.timeRange)) {
    issues.push("timeRange object is required.");
  } else {
    if (typeof value.timeRange.startTime !== "string") issues.push("timeRange.startTime is required.");
    if (typeof value.timeRange.endTime !== "string") issues.push("timeRange.endTime is required.");
  }

  if (!Array.isArray(value.events) || value.events.length < 1) {
    issues.push("At least one life event is required for rectification.");
  }

  if (issues.length) return fail("Invalid rectification payload.", issues);
  return ok(value as unknown as BTRInput);
}

export async function POST(request: NextRequest): Promise<NextResponse<BTRResponse>> {
  try {
    const limit = checkRateLimit(request, { scope: "astro-rectify", limit: 20, windowMs: 60 * 60_000 });
    if (!limit.allowed) return rateLimitResponse(limit.resetAt) as NextResponse<BTRResponse>;

    const parsedBody = await readJsonWithLimit(request, validateBTRBody, {
      maxBytes: 150_000,
      routeName: "astro-rectify",
    });

    if (!parsedBody.ok) {
      const details = parsedBody.issues?.length ? ` (${parsedBody.issues.join(" ")})` : "";
      return NextResponse.json(
        { success: false, error: `${parsedBody.error}${details}` },
        { status: 400 }
      );
    }

    const input = await resolveCityCoordinatesIfNeeded(parsedBody.data);
    const result = runBirthTimeRectification(input);

    if (!result.bestCandidate || result.totalCandidatesEvaluated === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No candidate birth times could be evaluated for the specified window and city.",
          result,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Birth time rectification failed";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
