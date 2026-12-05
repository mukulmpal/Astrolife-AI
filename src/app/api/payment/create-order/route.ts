import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import {
  getCheckoutPlanConfig,
  isPurchasablePlan,
  isSupportedCurrency,
  normalizeCurrency,
  type PurchasablePlanId,
  type SupportedCurrency,
} from "@/lib/plans";
import { recordAccountOrder } from "@/lib/server-payments";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimitDistributed, rateLimitResponse } from "@/lib/rate-limit";
import { fail, isRecord, ok, readJsonWithLimit, validationErrorResponse, type ValidationResult } from "@/lib/validation/api";
import { monitor } from "@/lib/server-monitoring";

type CreateOrderBody = { plan: PurchasablePlanId; currency: SupportedCurrency };

function validateCreateOrderBody(value: unknown): ValidationResult<CreateOrderBody> {
  if (!isRecord(value)) return fail("Payment payload must be an object.");
  const plan = (value as Record<string, unknown>).plan;
  const rawCurrency = (value as Record<string, unknown>).currency;
  if (!isPurchasablePlan(plan)) return fail("Invalid plan.");
  if (rawCurrency !== undefined && !isSupportedCurrency(rawCurrency)) {
    return fail("Invalid currency. Supported: INR, USD.");
  }
  return ok({ plan, currency: normalizeCurrency(rawCurrency) });
}

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keyId === "rzp_placeholder") {
      monitor.error("payment.gateway_not_configured", new Error("Missing Razorpay credentials"));
      return NextResponse.json(
        { error: "Payment gateway is not configured yet. Please configure Razorpay keys." },
        { status: 503 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    const limit = await checkRateLimitDistributed(req, { scope: "payment-create-order", limit: 15, windowMs: 15 * 60_000 });
    if (!limit.allowed) return rateLimitResponse(limit.resetAt);

    const parsed = await readJsonWithLimit(req, validateCreateOrderBody, { maxBytes: 8_000, routeName: "payment-create-order" });
    if (!parsed.ok) return validationErrorResponse(parsed);

    const { plan, currency } = parsed.data;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const planConfig = getCheckoutPlanConfig(plan, currency);

    const order = await razorpay.orders.create({
      amount: planConfig.amount,
      currency: planConfig.currency,
      notes: {
        userId: user.id,
        plan,
        currency: planConfig.currency,
        creditsToAdd: String(planConfig.creditsToAdd),
      },
    });

    await recordAccountOrder(order, user.id, plan, planConfig.amount, planConfig.currency);

    return NextResponse.json({
      orderId: order.id,
      amount: planConfig.amount,
      currency: planConfig.currency,
      name: planConfig.name,
      description: planConfig.description,
      creditsToAdd: planConfig.creditsToAdd,
      keyId: keyId,
    });
  } catch (error) {
    monitor.error("payment.create_order_failed", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
