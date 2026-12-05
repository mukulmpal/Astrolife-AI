import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { generateUnifiedPdf } from "@/lib/report/unified-pdf-service";
import { SITE_URL } from "@/lib/site-config";
import { getActiveDashaState, resolveGender } from "@/lib/report/dossier-shared-helpers";
import { resolveDossierChart } from "@/lib/report/dossier-birth-chart";
import { validationErrorResponse } from "@/lib/validation/api";
import { buildDossierEmailHtml, buildDossierEmailText } from "@/lib/email/dossier-email-template";
import { checkRateLimitDistributed, rateLimitResponse } from "@/lib/rate-limit";
import { isAdminUser, isBillingEnforced, isEliteEmail } from "@/lib/access";
import { getServerFeatureAccess } from "@/lib/server-feature-access";
import { createClient } from "@/lib/supabase/server";
import { monitor } from "@/lib/server-monitoring";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // 1. Rate limiting safeguard
    const limit = await checkRateLimitDistributed(request, {
      scope: "report-email-send",
      limit: 10,
      windowMs: 15 * 60_000,
    });
    if (!limit.allowed) {
      return rateLimitResponse(limit.resetAt);
    }

    const body = await request.json();
    const {
      email,
      seekerName = "Sacred Seeker",
      reportId,
      reportTitle = "Vedic Shastra Dossier",
      price = "₹499",
      orderId,
      paymentId,
      signature,
      chart: rawChart,
      birth,
      customer,
      gender,
      language,
      pdfPassword,
    } = body;

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }

    if (!reportId) {
      return NextResponse.json({ error: "Missing reportId." }, { status: 400 });
    }

    // 1b. Verify caller authorization: valid paid plan/Elite/Admin OR cryptographically verified Razorpay payment
    let isAuthorizedPaidUser = false;
    let isAuthenticated = false;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        isAuthenticated = true;
        if (user.email && (isAdminUser(user.email) || isEliteEmail(user.email))) {
          isAuthorizedPaidUser = true;
        }
      }
    } catch {
      // Unauthenticated
    }

    const access = await getServerFeatureAccess("reports");
    if (access.authenticated && (access.tier === "elite" || access.tier === "premium")) {
      isAuthorizedPaidUser = true;
    }

    let hasVerifiedPayment = false;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (orderId && paymentId && signature && keySecret) {
      try {
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(`${orderId}|${paymentId}`)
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
        monitor.warn("reports.send_email.signature_check_failed", {
          error: cryptoErr instanceof Error ? cryptoErr.message : String(cryptoErr),
        });
      }
    }

    if (isBillingEnforced() && !isAuthorizedPaidUser && !hasVerifiedPayment) {
      monitor.warn("reports.send_email.blocked", {
        authenticated: isAuthenticated,
        tier: access.tier,
      });
      return NextResponse.json(
        {
          ok: false,
          error: isAuthenticated
            ? "Verified payment or Pro/Elite plan required to email full dossier."
            : "Authentication or verified payment required to send PDF reports.",
        },
        { status: isAuthenticated ? 402 : 401 }
      );
    }

    const safeOrderId = orderId ? String(orderId) : `ORD_${Date.now().toString(36).toUpperCase()}`;
    const safePaymentId = paymentId ? String(paymentId) : `PAY_${Date.now().toString(36).toUpperCase()}`;
    const isSample = !isAuthorizedPaidUser && !hasVerifiedPayment;

    const resolved = resolveDossierChart({
      birth,
      chart: rawChart,
      name: seekerName,
      allowExample: isSample && body.isSample === true,
    });
    if (!resolved.ok) return validationErrorResponse(resolved);
    const chart = resolved.data;

    const resolvedGender = resolveGender(
      { gender: gender || customer?.gender || birth?.gender },
      rawChart
    );

    // 3. Compile high-grade vector PDFKit dossier (unified serverless pipeline)
    const normalizedLang: "en" | "hi" | "hinglish" =
      language === "hi" || language === "hinglish" ? language : "en";

    const reportDate = new Date();
    const dossierOptions = {
      fixedTimestamp: reportDate.toISOString(),
      reportId: String(reportId),
      reportTitle: String(reportTitle),
      customerName: chart.name,
      customerEmail: email,
      orderId: safeOrderId,
      paymentId: safePaymentId,
      isSample,
      gender: resolvedGender,
      language: normalizedLang,
      pdfPassword: !isSample && typeof pdfPassword === "string" ? pdfPassword.trim().slice(0, 64) : undefined,
    };

    const { buffer: pdfBuffer } = await generateUnifiedPdf({
      kind: "dossier",
      chart,
      options: dossierOptions,
    });

    const safeTitle = (reportTitle || "Dossier")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .replace(/\s+/g, "-");

    // 4. Construct rich royal email content
    const activeDashaPlanet = getActiveDashaState(chart, reportDate).activeMD?.planet;
    const emailParams = {
      seekerName: chart.name,
      reportTitle,
      reportId,
      price,
      orderId: safeOrderId,
      paymentId: safePaymentId,
      lagnaRashi: chart.lagnaRashi || "Ascendant",
      moonSign: chart.planets?.Moon?.sign || "Moon Sign",
      nakshatra: chart.planets?.Moon?.nakshatra || "Janma Nakshatra",
      mahadasha: activeDashaPlanet ? `${activeDashaPlanet} Mahadasha` : "Dasha unavailable",
      downloadUrl: `${SITE_URL}/dashboard/history`,
    };

    const htmlContent = buildDossierEmailHtml(emailParams);
    const textContent = buildDossierEmailText(emailParams);

    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || "AstroLife <onboarding@resend.dev>";

    // 5. Dispatch via Resend API if API key is present
    if (resendApiKey) {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: `ॐ Your Sacred Dossier: ${reportTitle} — AstroLife`,
          html: htmlContent,
          text: textContent,
          attachments: [
            {
              filename: `AstroLife-${safeTitle}.pdf`,
              content: Buffer.from(pdfBuffer).toString("base64"),
            },
          ],
        }),
      });

      if (!resendRes.ok) {
        const errorData = await resendRes.json().catch(() => ({}));
        console.error("[send-email] Resend API error:", errorData);
        return NextResponse.json(
          {
            ok: false,
            error: "Failed to send email via Resend",
            details: errorData,
          },
          { status: 502 }
        );
      }

      const resendData = await resendRes.json();
      return NextResponse.json({
        ok: true,
        sent: true,
        provider: "resend",
        id: resendData.id,
        recipient: email,
      });
    }

    // 6. Graceful Simulation Mode if RESEND_API_KEY is not yet populated
    console.log(`[send-email] [SIMULATED] Email to ${email} for "${reportTitle}" with ${pdfBuffer.length} bytes PDF.`);
    return NextResponse.json({
      ok: true,
      sent: false,
      simulated: true,
      note: "Email generated successfully in simulation mode. Add RESEND_API_KEY in .env.local / Vercel to dispatch live messages.",
      recipient: email,
    });
  } catch (err: unknown) {
    console.error("[reports/send-email] Fatal error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Failed to process email delivery",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
