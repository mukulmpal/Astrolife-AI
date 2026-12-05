import { NextRequest, NextResponse } from "next/server";
import { normalizeReportOptions } from "@/lib/report-html-generator";
import type { ReportOptions } from "@/lib/report-html-generator";
import type { ChartData } from "@/lib/astro-engine/calculations";
import { getServerFeatureAccess, premiumBlockedResponse } from "@/lib/server-feature-access";
import { monitor } from "@/lib/server-monitoring";
import { checkRateLimitDistributed, rateLimitResponse } from "@/lib/rate-limit";
import { fail, isRecord, ok, optionalText, readJsonWithLimit, validationErrorResponse, type ValidationResult } from "@/lib/validation/api";
import { validateChartData } from "@/lib/validation/chart";
import { createClient } from "@/lib/supabase/server";
import { isAdminUser, isEliteEmail } from "@/lib/access";
import { getPalmistrySession } from "@/lib/palmistry/storage";
import type { PalmRuleReport } from "@/lib/palmistry/types";
import { generateUnifiedPdf } from "@/lib/report/unified-pdf-service";
import { generateReportCode, trackReportGeneration } from "@/lib/report-tracker";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PdfRequestBody = {
  chart: ChartData;
  options: Partial<ReportOptions> & { pdfPassword?: string };
};

function reviveChartDates(chart: ChartData): ChartData {
  return {
    ...chart,
    dashas: (chart.dashas ?? []).map((entry) => ({
      ...entry,
      start: entry.start instanceof Date ? entry.start : new Date(entry.start),
      end: entry.end instanceof Date ? entry.end : new Date(entry.end),
    })),
    antardasha: (chart.antardasha ?? []).map((entry) => ({
      ...entry,
      start: entry.start instanceof Date ? entry.start : new Date(entry.start),
      end: entry.end instanceof Date ? entry.end : new Date(entry.end),
    })),
  };
}

function validatePdfBody(value: unknown): ValidationResult<PdfRequestBody> {
  if (!isRecord(value)) return fail("PDF payload must be an object.");
  const chartResult = validateChartData(value.chart);
  if (!chartResult.ok) return chartResult;
  const rawOptions = isRecord(value.options) ? value.options : {};
  const options = rawOptions as Partial<ReportOptions>;
  const rawLang = typeof rawOptions.language === "string" ? rawOptions.language.toLowerCase().trim() : undefined;
  if (rawLang === "hi" || rawLang === "hindi") {
    options.language = "hi";
  } else if (rawLang === "en" || rawLang === "english") {
    options.language = "en";
  }
  const palmistrySessionId = optionalText(rawOptions.palmistrySessionId, 120);
  if (palmistrySessionId) options.palmistrySessionId = palmistrySessionId;
  const pdfPassword = optionalText(rawOptions.pdfPassword, 64);
  return ok({
    chart: reviveChartDates(chartResult.data),
    options: pdfPassword ? { ...options, pdfPassword } : options,
  });
}

async function attachPalmistryFusion(options: Partial<ReportOptions>, userId?: string | null): Promise<Partial<ReportOptions>> {
  if (options.type !== "elite" || options.palmistryFusion?.palmResult || !options.palmistrySessionId || !userId) {
    return options;
  }

  const session = await getPalmistrySession({ sessionId: options.palmistrySessionId, userId });
  const result = isRecord(session?.result) ? session.result as unknown as PalmRuleReport : undefined;
  if (!result) return options;

  return {
    ...options,
    palmistryFusion: {
      ...options.palmistryFusion,
      palmResult: result,
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    let isAdmin = false;
    let authUser: { id: string; email?: string } | null = null;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        authUser = { id: user.id, email: user.email };
        isAdmin = Boolean(user.email && (isAdminUser(user.email) || isEliteEmail(user.email)));
      }
    } catch {
      // Unauthenticated
    }

    if (!isAdmin) {
      const limit = await checkRateLimitDistributed(request, { scope: "api-generate-pdf", limit: 12, windowMs: 60 * 60_000 });
      if (!limit.allowed) return rateLimitResponse(limit.resetAt);
    }

    const parsed = await readJsonWithLimit(request, validatePdfBody, { maxBytes: 900_000, routeName: "generate-pdf" });
    if (!parsed.ok) return validationErrorResponse(parsed);

    const body = parsed.data;
    const { chart, options } = body;
    const safeOptions = normalizeReportOptions(options ?? {});
    const startTime = Date.now();
    const reportCode = generateReportCode();
    safeOptions.reportCode = reportCode;
    const access = await getServerFeatureAccess(safeOptions.type === "basic" || safeOptions.type === "evidence-first" ? "basic_kundli" : "reports");
    if (!access.allowed && !isAdmin) {
      monitor.warn("premium.blocked", {
        feature: access.feature,
        reason: access.reason,
        tier: access.tier,
      });

      return NextResponse.json(
        premiumBlockedResponse(access),
        { status: access.authenticated ? 402 : 401 },
      );
    }

    // ── Dedicated Pure Deterministic Evidence-First PDF Pipeline ─────────────
    if (safeOptions.type === "evidence-first") {
      const pdfResult = await generateUnifiedPdf({
        kind: "evidence-first",
        chart,
        subjectName: chart.name || "Astrological Subject",
        pdfPassword: options.pdfPassword,
      });

      const safeName = (chart.name || "Report")
        .replace(/[^a-zA-Z0-9 ]/g, "")
        .trim()
        .replace(/\s+/g, "-");

      monitor.info("report_pdf.evidence_first.generated", {
        feature: "evidence_first_report",
        tier: access.tier,
      });

      await trackReportGeneration({
        reportCode,
        reportType: "evidence-first",
        reportTitle: "KP Evidence-First Classical Edition",
        pageCount: "6 pages",
        userId: authUser?.id ?? null,
        userEmail: authUser?.email || "Anonymous",
        isAdminGenerated: isAdmin,
        isSample: false,
        nativeName: chart.name || "Subject",
        nativeDob: chart.dob,
        nativeTob: chart.tob,
        nativeCity: chart.city,
        nativeLat: chart.lat,
        nativeLon: chart.lon,
        nativeTz: chart.tz,
        lagnaRashi: chart.lagnaRashi,
        moonSign: chart.planets?.Moon?.sign,
        nakshatra: chart.planets?.Moon?.nakshatra,
        generatedAt: new Date().toISOString(),
        generationDurationMs: Date.now() - startTime,
        pdfEngine: pdfResult.engine,
        status: "success",
      });

      return new NextResponse(new Uint8Array(pdfResult.buffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="AstroLife-Evidence-Report-${safeName}.pdf"`,
          "Cache-Control": "no-store",
          "X-AstroLife-Report-Code": reportCode,
          "X-AstroLife-Report-Template": "evidence-first-classical-v1",
          "X-AstroLife-PDF-Engine": pdfResult.engine,
        },
      });
    }

    if (safeOptions.type === "elite" && access.enforced && access.tier !== "elite" && !isAdmin) {
      monitor.warn("premium.blocked", {
        feature: "reports",
        reason: "upgrade_required",
        tier: access.tier,
        reportType: safeOptions.type,
      });

      return NextResponse.json(
        {
          allowed: false,
          feature: "reports",
          tier: access.tier,
          requiredTier: "elite",
          reason: "upgrade_required",
          message: "Elite PDF requires Elite access.",
        },
        { status: 402 },
      );
    }

    // Generate vector PDF via unified PDFKit pipeline (zero Chromium dependency)
    let userId: string | null = null;
    if (options.palmistrySessionId) {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      userId = data.user?.id ?? null;
    }
    const reportOptions = await attachPalmistryFusion({ ...options, ...safeOptions }, userId);
    const isSample = access.tier === "free" && !isAdmin;
    const pdfResult = await generateUnifiedPdf({
      kind: "dossier",
      chart,
      options: {
        reportId: reportOptions.type || safeOptions.type,
        reportTitle: `AstroLife ${(reportOptions.type || safeOptions.type).toUpperCase()} Report`,
        customerName: chart.name || "Sacred Seeker",
        orderId: isSample ? "SAMPLE_PREVIEW" : reportCode,
        isSample,
        reportCode,
        language: safeOptions.language === "hi" ? "hi" : "en",
        pdfPassword: !isSample ? options.pdfPassword : undefined,
      },
    });
    const pdf = pdfResult.buffer;

    const safeName = (chart.name || "Report")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .replace(/\s+/g, "-");

    monitor.info("report_pdf.generated", {
      feature: "reports",
      tier: access.tier,
      reportType: safeOptions.type,
      palette: safeOptions.palette,
      cover: safeOptions.cover,
      engine: pdfResult.engine,
    });

    const durationMs = Date.now() - startTime;
    await trackReportGeneration({
      reportCode,
      reportType: safeOptions.type,
      reportTitle: `AstroLife ${safeOptions.type.toUpperCase()} Report`,
      pageCount: safeOptions.type === "elite" ? "10 pages" : "9 pages",
      userId: authUser?.id ?? null,
      userEmail: authUser?.email || "Anonymous",
      isAdminGenerated: isAdmin,
      isSample,
      nativeName: chart.name || "Subject",
      nativeDob: chart.dob,
      nativeTob: chart.tob,
      nativeCity: chart.city,
      nativeLat: chart.lat,
      nativeLon: chart.lon,
      nativeTz: chart.tz,
      lagnaRashi: chart.lagnaRashi,
      moonSign: chart.planets?.Moon?.sign,
      nakshatra: chart.planets?.Moon?.nakshatra,
      generatedAt: new Date().toISOString(),
      generationDurationMs: durationMs,
      pdfEngine: pdfResult.engine,
      status: "success",
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="AstroLife-${safeName}.pdf"`,
        "Cache-Control": "no-store",
        "X-AstroLife-Report-Code": reportCode,
        "X-AstroLife-Report-Template": "cosmic-blueprint-v2",
        "X-AstroLife-Report-Palette": safeOptions.palette,
        "X-AstroLife-Report-Cover": safeOptions.cover,
        "X-AstroLife-PDF-Engine": pdfResult.engine,
      },
    });
  } catch (err) {
    monitor.error("report_pdf.failed", err);
    return NextResponse.json(
      { error: "PDF generation failed", detail: String(err) },
      { status: 500 }
    );
  }
}
