import { NextRequest, NextResponse } from "next/server";

import { checkRateLimitDistributed, rateLimitResponse } from "@/lib/rate-limit";
import { monitor } from "@/lib/server-monitoring";
import {
  fetchCapturedOrder,
  fulfillCapturedOrder,
  PaymentVerificationError,
  verifyRazorpaySignature,
} from "@/lib/server-payments";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const limit = await checkRateLimitDistributed(req, { scope: "legacy-payment-verify", limit: 20, windowMs: 15 * 60_000 });
    if (!limit.allowed) return rateLimitResponse(limit.resetAt);

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: "Razorpay credentials not configured on server" }, { status: 500 });
    }

    let body: { razorpay_order_id?: unknown; razorpay_payment_id?: unknown; razorpay_signature?: unknown } | null;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const orderId = typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id.trim() : "";
    const paymentId = typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id.trim() : "";
    if (!orderId || !paymentId || !verifyRazorpaySignature(`${orderId}|${paymentId}`, body?.razorpay_signature, keySecret)) {
      return NextResponse.json({ success: false, error: "Invalid payment verification details" }, { status: 400 });
    }

    const order = await fetchCapturedOrder(orderId, paymentId);
    const auth = await createClient();
    const { data: { user } } = await auth.auth.getUser();
    if (order.plan && !user) {
      return NextResponse.json({ error: "Login required to verify this account purchase" }, { status: 401 });
    }
    if ((order.plan || (order.userId && user)) && order.userId !== user?.id) {
      return NextResponse.json({ error: "Payment order mismatch" }, { status: 400 });
    }

    const userId = order.userId ?? user?.id;
    if (userId) {
      const fulfillment = await fulfillCapturedOrder(order, userId);
      if (fulfillment.status === "requires_reconciliation") {
        return NextResponse.json(
          { error: "Payment needs reconciliation. Please contact support without paying again." },
          { status: 409 },
        );
      }
      if (fulfillment.status === "order_conflict") {
        return NextResponse.json({ error: "Payment order mismatch" }, { status: 400 });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully",
      order_id: orderId,
      payment_id: paymentId,
      plan: order.plan ?? null,
    });
  } catch (error) {
    if (error instanceof PaymentVerificationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    monitor.error("verify_payment.fulfillment_failed", error);
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 });
  }
}
