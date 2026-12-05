import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getCheckoutPlanConfig, isSupportedCurrency } from "@/lib/plans";
import { recordAccountOrder, resolveAccountPlan } from "@/lib/server-payments";
import { createClient } from "@/lib/supabase/server";

const CHECKOUT_PLAN_AMOUNTS: Record<string, number> = {
  trial: 100,
  express: 9900,
  consultation_live: 49900,
};

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay credentials not configured on the server" },
        { status: 401 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const { amount, currency = "INR", receipt, notes } = body || {};

    let numericAmount = Number(amount);
    if (!numericAmount || isNaN(numericAmount) || numericAmount < 100) {
      return NextResponse.json(
        { error: "Amount must be at least 100 paise (₹1.00)" },
        { status: 400 }
      );
    }

    const rawNotes = notes && typeof notes === "object" && !Array.isArray(notes)
      ? { ...(notes as Record<string, string>) }
      : undefined;

    // This dossier is not available for new sales until its advertised audio
    // and listening-guide deliverables are backed by a dedicated renderer.
    // Keep the check server-side so a hidden or stale UI cannot create an order.
    if (rawNotes?.report_id === "astro_sound") {
      return NextResponse.json(
        { error: "The Astro-Sound paid dossier is temporarily unavailable. No order was created." },
        { status: 409 }
      );
    }

    // Enforce server-authoritative pricing for known plans
    const planKey = rawNotes?.plan_id || rawNotes?.plan;
    const accountPlan = resolveAccountPlan(planKey);
    const orderCurrency = typeof currency === "string" ? currency.toUpperCase() : "INR";
    if (planKey && Object.hasOwn(CHECKOUT_PLAN_AMOUNTS, planKey)) {
      numericAmount = CHECKOUT_PLAN_AMOUNTS[planKey];
    }

    // Bind order to authenticated user when logged in
    let authUserId: string | undefined;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      authUserId = user?.id;
    } catch {
      // Guest one-time checkout remains supported
    }

    if (accountPlan && !authUserId) {
      return NextResponse.json({ error: "Login required to purchase an account plan." }, { status: 401 });
    }
    if (accountPlan) {
      if (!isSupportedCurrency(orderCurrency)) {
        return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });
      }
      numericAmount = getCheckoutPlanConfig(accountPlan, orderCurrency).amount;
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    try {
      const orderOptions: {
        amount: number;
        currency: string;
        receipt?: string;
        notes?: Record<string, string>;
      } = {
        amount: Math.round(numericAmount),
        currency: orderCurrency,
        receipt: typeof receipt === "string" ? receipt : `rcpt_${Date.now()}`,
      };

      if (rawNotes) delete rawNotes.userId;
      if (rawNotes || authUserId) {
        orderOptions.notes = {
          ...rawNotes,
          ...(authUserId ? { userId: authUserId } : {}),
          ...(accountPlan ? { plan_id: accountPlan, plan: accountPlan, currency: orderCurrency } : {}),
        };
      }

      const order = await razorpay.orders.create(orderOptions);
      if (accountPlan && authUserId) {
        await recordAccountOrder(order, authUserId, accountPlan, orderOptions.amount, orderCurrency);
      }

      return NextResponse.json({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: keyId,
      });
    } catch (rzpErr: unknown) {
      const err = rzpErr as {
        statusCode?: number;
        error?: { description?: string; code?: string };
        message?: string;
      };
      console.error("Razorpay API order creation failed:", err);

      const statusCode = err?.statusCode === 401 ? 401 : 500;
      const errorMessage =
        err?.error?.description ||
        err?.message ||
        "Razorpay API order creation failed";

      return NextResponse.json({ error: errorMessage }, { status: statusCode });
    }
  } catch (err: unknown) {
    const error = err as Error;
    console.error("Unhandled error in /api/create-order:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
