import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { resolveCapturedOrder, verifyRazorpaySignature } from "./server-payments";

const order = {
  id: "order_test",
  amount: 9900,
  currency: "INR",
  notes: { plan: "pack_10", userId: "test-account" },
};
const payment = {
  id: "pay_test",
  order_id: order.id,
  currency: order.currency,
  amount: order.amount,
  status: "captured",
  amount_refunded: 0,
};

test("capture verification uses the gateway's actual order and payment data", () => {
  assert.deepEqual(resolveCapturedOrder(order, payment, order.id, payment.id), {
    orderId: order.id,
    paymentId: payment.id,
    amount: 9900,
    currency: "INR",
    userId: "test-account",
    plan: "pack_10",
    orderKind: "pack_10",
  });

  const oldOrder = { ...order, notes: { ...order.notes, plan: "pro" } };
  assert.equal(resolveCapturedOrder(oldOrder, payment, order.id, payment.id).plan, "premium");
});

test("different provider payment ID, order ID, amount, or currency rejects fulfillment", () => {
  const mismatches = [
    { id: "pay_different" },
    { order_id: "order_different" },
    { amount: 100 },
    { currency: "USD" },
  ];
  for (const mismatch of mismatches) {
    assert.throws(() => resolveCapturedOrder(order, { ...payment, ...mismatch }, order.id, payment.id), { status: 400 });
  }
});

test("an authorized or refunded payment does not fulfill an order", () => {
  assert.throws(() => resolveCapturedOrder(order, { ...payment, status: "authorized" }, order.id, payment.id), { status: 409 });
  assert.throws(() => resolveCapturedOrder(order, { ...payment, amount_refunded: 100 }, order.id, payment.id), { status: 409 });
});

test("signature verification uses the complete payload and rejects malformed signatures", () => {
  const secret = "local-test-key";
  const body = '{"event":"payment.captured"}';
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(verifyRazorpaySignature(body, signature, secret), true);
  assert.equal(verifyRazorpaySignature(body + "\n", signature, secret), false);
  assert.equal(verifyRazorpaySignature(body, "z".repeat(64), secret), false);
  assert.equal(verifyRazorpaySignature(body, null, secret), false);
});
