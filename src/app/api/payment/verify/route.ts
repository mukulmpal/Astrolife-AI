import { NextRequest, NextResponse } from "next/server";
import { isPurchasablePlan, type PurchasablePlanId } from "@/lib/plans";
import {
  fetchCapturedOrder,
  fulfillCapturedOrder,
  PaymentVerificationError,
  verifyRazorpaySignature,
} from "@/lib/server-payments";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimitDistributed, rateLimitResponse } from "@/lib/rate-limit";
import { fail, isRecord, ok, readJsonWithLimit, sanitizeText, validationErrorResponse, type ValidationResult } from "@/lib/validation/api";

type VerifyPaymentBody = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  plan: PurchasablePlanId;
};

function validateVerifyPaymentBody(value: unknown): ValidationResult<VerifyPaymentBody> {
  if (!isRecord(value)) return fail("Payment verification payload must be an object.");
  const razorpay_order_id = sanitizeText(value.razorpay_order_id, 120);
  const razorpay_payment_id = sanitizeText(value.razorpay_payment_id, 120);
  const razorpay_signature = sanitizeText(value.razorpay_signature, 256);
  const issues: string[] = [];

  if (!razorpay_order_id) issues.push("razorpay_order_id is required.");
  if (!razorpay_payment_id) issues.push("razorpay_payment_id is required.");
  if (!razorpay_signature || !/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
    issues.push("razorpay_signature must be a valid SHA-256 hex signature.");
  }
  if (!isPurchasablePlan(value.plan)) issues.push("Invalid plan.");

  if (issues.length) return fail("Invalid payment payload.", issues);
  return ok({
    razorpay_order_id: razorpay_order_id!,
    razorpay_payment_id: razorpay_payment_id!,
    razorpay_signature: razorpay_signature!,
    plan: value.plan as PurchasablePlanId,
  });
}

export async function POST(req: NextRequest) {
  try {
    const limit = await checkRateLimitDistributed(req, { scope: "payment-verify", limit: 20, windowMs: 15 * 60_000 });
    if (!limit.allowed) return rateLimitResponse(limit.resetAt);

    const parsed = await readJsonWithLimit(req, validateVerifyPaymentBody, { maxBytes: 12_000, routeName: "payment-verify" });
    if (!parsed.ok) return validationErrorResponse(parsed);

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      plan,
    } = parsed.data;

    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpaySecret) {
      console.error("RAZORPAY_KEY_SECRET is not configured on the server");
      return NextResponse.json({ error: "Payment verification service misconfigured" }, { status: 500 });
    }

    if (!verifyRazorpaySignature(`${razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature, razorpaySecret)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const order = await fetchCapturedOrder(razorpay_order_id, razorpay_payment_id);
    if (order.userId !== user.id || order.plan !== plan) {
      return NextResponse.json({ error: "Payment order mismatch" }, { status: 400 });
    }

    const fulfillment = await fulfillCapturedOrder(order, user.id);
    if (fulfillment.status === "requires_reconciliation") {
      return NextResponse.json(
        { error: "Payment needs reconciliation. Please contact support without paying again." },
        { status: 409 },
      );
    }
    if (fulfillment.status === "order_conflict") {
      return NextResponse.json({ error: "Payment order mismatch" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: fulfillment.status === "applied" ? "Payment verified successfully" : "Payment already verified",
      plan,
      currency: order.currency,
      creditsAdded: fulfillment.creditsAdded ?? 0,
      expiresAt: fulfillment.expiresAt ?? undefined,
    });
  } catch (error) {
    if (error instanceof PaymentVerificationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Verify payment failed:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 });
  }
}
