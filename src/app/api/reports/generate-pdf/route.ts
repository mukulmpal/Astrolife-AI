import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { generateUnifiedPdf } from "@/lib/report/unified-pdf-service";
import { generatePackageDossierHTML } from "@/lib/report/package-dossier-html-generator";
import { resolveGender } from "@/lib/report/dossier-shared-helpers";
import { resolveDossierChart } from "@/lib/report/dossier-birth-chart";
import { validationErrorResponse } from "@/lib/validation/api";
import { isEliteEmail, isAdminUser, resolveTrustedUserTier } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { generateReportCode, trackReportGeneration } from "@/lib/report-tracker";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      reportId,
      reportTitle,
      chart: rawChart,
      birth,
      customer,
      gender,
      orderId,
      paymentId,
      signature,
      language,
      pdfPassword,
    } = body;

    if (!reportId) {
      return NextResponse.json({ error: "Missing reportId" }, { status: 400 });
    }

    const startTime = Date.now();
    const reportCode = generateReportCode();
    let authUser: { id: string; email?: string } | null = null;

    // Server-verified access control: Check authenticated session user (preserves all Elite/Admin users)
    let isEliteOrAdmin = false;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        authUser = { id: user.id, email: user.email };
        if (
          (user.email && (isEliteEmail(user.email) || isAdminUser(user.email))) ||
          user.app_metadata?.subscription_tier === "elite"
        ) {
          isEliteOrAdmin = true;
        } else {
          const { data: profile } = await supabase
            .from("profiles")
            .select("subscription_tier,subscription_expires_at")
            .eq("id", user.id)
            .maybeSingle();

          const trustedTier = resolveTrustedUserTier({
            email: user.email,
            appMetadata: user.app_metadata as Record<string, unknown> | undefined,
            profileTier: profile?.subscription_tier,
            profileExpiresAt: profile?.subscription_expires_at,
          });
          if (trustedTier === "elite") {
            isEliteOrAdmin = true;
          }
        }
      }
    } catch {
      // Unauthenticated / guest
    }

    // Cryptographic verification: Verify Razorpay HMAC-SHA256 signature
    let hasVerifiedPayment = false;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (orderId && paymentId && signature && keySecret) {
      try {
        const payload = `${orderId}|${paymentId}`;
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(payload)
          .digest("hex");

        const expectedBuf = Buffer.from(expectedSignature, "utf8");
        const receivedBuf = Buffer.from(String(signature), "utf8");

        if (
          expectedBuf.length === receivedBuf.length &&
          crypto.timingSafeEqual(expectedBuf, receivedBuf)
        ) {
          hasVerifiedPayment = true;
        }
      } catch (cryptoErr) {
        console.warn("[reports/generate-pdf] Signature validation error:", cryptoErr);
      }
    }

    const isSample = body.isSample === true || String(reportTitle || "").toUpperCase().includes("SAMPLE") || (!hasVerifiedPayment && !isEliteOrAdmin);

    const resolved = resolveDossierChart({
      birth,
      chart: rawChart,
      name: customer?.name,
      allowExample: isSample && body.isSample === true,
    });
    if (!resolved.ok) return validationErrorResponse(resolved);
    const chart = resolved.data;

    const resolvedGender = resolveGender(
      { gender: gender || customer?.gender || birth?.gender },
      rawChart
    );

    const normalizedLang: "en" | "hi" | "hinglish" =
      language === "hi" || language === "hinglish" ? language : "en";

    const dossierOptions = {
      reportId: String(reportId),
      reportTitle: String(reportTitle || "AstroLife Sacred Dossier"),
      customerName: chart.name,
      customerEmail: customer?.email,
      customerPhone: customer?.phone,
      orderId: isSample ? "SAMPLE_PREVIEW" : (orderId || reportCode),
      paymentId: isSample ? "SAMPLE_PREVIEW" : paymentId,
      isSample,
      reportCode,
      gender: resolvedGender,
      language: normalizedLang,
      pdfPassword: !isSample && typeof pdfPassword === "string" ? pdfPassword.trim().slice(0, 64) : undefined,
    };

    let pdfBuffer: Buffer;
    let pdfEngineUsed: string;
    let resolvedPageCount: number | undefined;
    let resolvedByteLength: number;

    const isAdminOnly = Boolean(authUser?.email && isAdminUser(authUser.email));

    if (isAdminOnly) {
      try {
        const html = generatePackageDossierHTML(chart, dossierOptions);
        const puppeteer = (await import("puppeteer-core")).default;
        const isMac = process.platform === "darwin";
        let executablePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
        let args = ["--no-sandbox", "--disable-setuid-sandbox"];
        if (!isMac) {
          const chromium = (await import("@sparticuz/chromium")).default;
          chromium.setGraphicsMode = false;
          executablePath = await chromium.executablePath();
          args = chromium.args;
        }
        const browser = await puppeteer.launch({
          executablePath,
          headless: true,
          args,
        });
        try {
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: "load" });
          const rawPdf = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
            preferCSSPageSize: true,
          });
          pdfBuffer = Buffer.from(rawPdf);
          pdfEngineUsed = "puppeteer-masterwork-24p";
          resolvedPageCount = 24;
          resolvedByteLength = pdfBuffer.length;
        } finally {
          await browser.close();
        }
      } catch (puppeteerErr) {
        console.warn("[generate-pdf/route] Puppeteer masterwork fallback to PDFKit:", puppeteerErr);
        const pdfResult = await generateUnifiedPdf({
          kind: "dossier",
          chart,
          options: dossierOptions,
        });
        pdfBuffer = pdfResult.buffer;
        pdfEngineUsed = pdfResult.engine;
        resolvedPageCount = pdfResult.pageCount;
        resolvedByteLength = pdfResult.byteLength;
      }
    } else {
      // Unified serverless vector PDFKit pipeline (<1s, zero Chromium RAM overhead)
      const pdfResult = await generateUnifiedPdf({
        kind: "dossier",
        chart,
        options: dossierOptions,
      });
      pdfBuffer = pdfResult.buffer;
      pdfEngineUsed = pdfResult.engine;
      resolvedPageCount = pdfResult.pageCount;
      resolvedByteLength = pdfResult.byteLength;
    }

    const safeTitle = (reportTitle || "Report")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .replace(/\s+/g, "-");

    const safeSubject = (chart.name || "Seeker")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .replace(/\s+/g, "-");

    const filename = isSample
      ? `AstroLife-SAMPLE-${safeTitle}.pdf`
      : `AstroLife-${safeTitle}-${safeSubject}.pdf`;

    await trackReportGeneration({
      reportCode,
      reportType: String(reportId),
      reportTitle: String(reportTitle || "AstroLife Sacred Dossier"),
      pageCount: resolvedPageCount !== undefined ? `${resolvedPageCount} pages` : "Unknown",
      userId: authUser?.id ?? null,
      userEmail: authUser?.email || customer?.email || "Anonymous",
      isAdminGenerated: isEliteOrAdmin,
      isSample,
      nativeName: chart.name || customer?.name || "Subject",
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
      pdfEngine: pdfEngineUsed,
      status: "success",
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-AstroLife-Report-Code": reportCode,
        "X-AstroLife-Report-ID": String(reportId),
        "X-AstroLife-Sample-Mode": isSample ? "true" : "false",
        "X-AstroLife-Template-Tier": "elite-dossier-v1",
        "X-AstroLife-PDF-Engine": pdfEngineUsed,
        "X-AstroLife-PDF-Bytes": String(resolvedByteLength),
      },
    });
  } catch (err: unknown) {
    console.error("[generate-pdf/route] Error:", err);
    return NextResponse.json(
      { error: "Failed to generate dossier PDF", detail: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
