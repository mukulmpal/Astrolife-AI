import { NextRequest, NextResponse } from "next/server";

import {
  fetchCapturedOrder,
  fulfillCapturedOrder,
  getRazorpay,
  PaymentVerificationError,
  verifyRazorpaySignature,
} from "@/lib/server-payments";
import { monitor } from "@/lib/server-monitoring";

type CaptureEvent = {
  event?: string;
  payload?: {
    payment?: { entity?: { order_id?: string; id?: string } };
    order?: { entity?: { id?: string } };
  };
};

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("RAZORPAY_WEBHOOK_SECRET is not configured on server");
    return NextResponse.json({ error: "Webhook is not configured" }, { status: 500 });
  }

  try {
    const rawBody = await req.text();
    if (!verifyRazorpaySignature(rawBody, req.headers.get("x-razorpay-signature"), webhookSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    let event: CaptureEvent;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    if (event?.event !== "payment.captured" && event?.event !== "order.paid") {
      return NextResponse.json({ status: "ignored" });
    }

    const order = event.payload?.order?.entity;
    const payment = event.payload?.payment?.entity;
    const orderId = payment?.order_id || order?.id;
    if (typeof orderId !== "string" || !orderId.startsWith("order_")) {
      return NextResponse.json({ status: "ignored" });
    }

    let paymentId = payment?.id;
    if (!paymentId && event.event === "order.paid") {
      const { items } = await getRazorpay().orders.fetchPayments(orderId);
      const captured = items.filter((p) => p.status === "captured" && (p.amount_refunded ?? 0) === 0);
      if (captured.length === 1) paymentId = captured[0].id;
    }
    if (typeof paymentId !== "string" || !paymentId.startsWith("pay_")) {
      return NextResponse.json({ error: "Captured payment is not yet available" }, { status: 503 });
    }

    const capture = await fetchCapturedOrder(orderId, paymentId);
    if (!capture.userId) return NextResponse.json({ status: "ignored" });

    const fulfillment = await fulfillCapturedOrder(capture, capture.userId);
    if (fulfillment.status === "requires_reconciliation" || fulfillment.status === "order_conflict") {
      monitor.warn("payment.webhook_reconciliation_required", { orderId, status: fulfillment.status });
    }
    return NextResponse.json({ status: fulfillment.status });
  } catch (error) {
    if (error instanceof PaymentVerificationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    monitor.error("payment.webhook_fulfillment_failed", error);
    return NextResponse.json({ error: "Payment fulfillment failed" }, { status: 500 });
  }
}
