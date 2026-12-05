import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

import { getCheckoutPlanConfig, isPurchasablePlan, isSupportedCurrency, type PurchasablePlanId } from "./plans";
import { createAdminClient } from "./supabase/admin";

export function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || keyId === "rzp_placeholder") {
    throw new Error("Razorpay is not configured");
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export function verifyRazorpaySignature(payload: string, signature: unknown, secret: string): boolean {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export function resolveAccountPlan(value: unknown): PurchasablePlanId | undefined {
  const plan = value === "pro" ? "premium" : value;
  return isPurchasablePlan(plan) ? plan : undefined;
}

export class PaymentVerificationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type ProviderOrder = {
  id: string;
  currency: string;
  amount: number | string;
  notes?: Readonly<Record<string, unknown>>;
};

type ProviderPayment = {
  id: string;
  order_id?: string | null;
  amount: number | string;
  currency: string;
  status: string;
  amount_refunded?: number;
};

export function resolveCapturedOrder(order: ProviderOrder, payment: ProviderPayment, orderId: string, paymentId: string) {
  const amount = Number(order.amount);
  if (
    order.id !== orderId || payment.id !== paymentId || payment.order_id !== orderId ||
    !Number.isSafeInteger(amount) || amount <= 0 ||
    Number(payment.amount) !== amount || payment.currency !== order.currency
  ) {
    throw new PaymentVerificationError("Payment and order details do not match.", 400);
  }

  if (payment.status === "refunded" || (payment.amount_refunded ?? 0) !== 0) {
    throw new PaymentVerificationError("This payment has a refund. Please contact support.", 409);
  }
  if (payment.status !== "captured") {
    throw new PaymentVerificationError("Payment confirmation is pending. Check your dashboard shortly. Please do not pay again.", 409);
  }

  const notes = order.notes;
  return {
    orderId,
    paymentId,
    amount,
    currency: order.currency,
    userId: typeof notes?.userId === "string" ? notes.userId : undefined,
    plan: resolveAccountPlan(notes?.plan_id ?? notes?.plan),
    orderKind: notes?.plan_id ?? notes?.plan,
  };
}

export async function fetchCapturedOrder(orderId: string, paymentId: string) {
  const razorpay = getRazorpay();
  const [order, payment] = await Promise.all([
    razorpay.orders.fetch(orderId),
    razorpay.payments.fetch(paymentId),
  ]);
  return resolveCapturedOrder(order, payment, orderId, paymentId);
}

export async function recordAccountOrder(order: ProviderOrder, userId: string, plan: PurchasablePlanId, amount: number, currency: string) {
  if (Number(order.amount) !== amount || order.currency !== currency) {
    throw new Error("Gateway returned a different checkout amount or currency");
  }
  const { error } = await createAdminClient().from("payments").insert({
    user_id: userId,
    plan,
    provider: "razorpay",
    provider_order_id: order.id,
    amount_paise: amount,
    currency,
    status: "created",
  });
  if (error) throw new Error(`Could not record checkout order (${error.code})`);
}

type Fulfillment = {
  status: "applied" | "already_fulfilled" | "requires_reconciliation" | "order_conflict";
  creditsAdded?: number;
  expiresAt?: string | null;
};

export async function fulfillCapturedOrder(order: ReturnType<typeof resolveCapturedOrder>, userId: string): Promise<Fulfillment> {
  if (order.plan && (!isSupportedCurrency(order.currency) || order.userId !== userId)) {
    throw new PaymentVerificationError("Payment order does not match this account.", 400);
  }

  const plan = order.plan ?? (
    order.orderKind === "trial" || order.orderKind === "express" || order.orderKind === "consultation_live"
      ? order.orderKind
      : "one_time"
  );
  const credits = order.plan && isSupportedCurrency(order.currency)
    ? getCheckoutPlanConfig(order.plan, order.currency).creditsToAdd
    : 0;

  const { data, error } = await createAdminClient().rpc("fulfill_razorpay_order", {
    p_order_id: order.orderId,
    p_payment_id: order.paymentId,
    p_user_id: userId,
    p_plan: plan,
    p_amount: order.amount,
    p_currency: order.currency,
    p_credits: credits,
  });

  if (error) throw new Error(`Payment fulfillment transaction failed (${error.code})`);
  if (!data || !["applied", "already_fulfilled", "requires_reconciliation", "order_conflict"].includes(data.status)) {
    throw new Error("Payment fulfillment transaction returned an invalid result");
  }
  return data as Fulfillment;
}
