export type SupportedCurrency = "INR" | "USD";
export type PaidPlanId = "premium" | "elite";
export type AiCreditPackId = "pack_10" | "pack_30" | "pack_75";
export type PurchasablePlanId = PaidPlanId | AiCreditPackId;

export const PAID_PLANS: Record<PaidPlanId, {
  amount: number;
  usdAmountCents: number;
  currency: "INR";
  name: string;
  description: string;
}> = {
  premium: {
    amount: 49900,
    usdAmountCents: 999,
    currency: "INR",
    name: "AstroLife Pro",
    description: "Unlimited AI Chat + All Engines + Watermark-free Vector PDF Reports",
  },
  elite: {
    amount: 199900,
    usdAmountCents: 2999,
    currency: "INR",
    name: "AstroLife Elite",
    description: "Everything + Jaimini + D-1 to D-60 + Astro-Vastu + BTR + Marriage Timing",
  },
};

export const AI_CREDIT_PACKS: Record<AiCreditPackId, {
  id: AiCreditPackId;
  credits: number;
  inrPaise: number;
  usdCents: number;
  inrDisplay: string;
  usdDisplay: string;
  name: string;
  badge: string;
  description: string;
}> = {
  pack_10: {
    id: "pack_10",
    credits: 10,
    inrPaise: 9900,
    usdCents: 299,
    inrDisplay: "₹99",
    usdDisplay: "$2.99",
    name: "10 AI Questions Pack",
    badge: "Starter Pack",
    description: "10 non-expiring Vedic AI chart questions across any specialist agent.",
  },
  pack_30: {
    id: "pack_30",
    credits: 30,
    inrPaise: 24900,
    usdCents: 699,
    inrDisplay: "₹249",
    usdDisplay: "$6.99",
    name: "30 AI Questions Pack",
    badge: "Best Value",
    description: "30 non-expiring questions with KP, Dasha & Lal Kitab synthesis.",
  },
  pack_75: {
    id: "pack_75",
    credits: 75,
    inrPaise: 49900,
    usdCents: 1299,
    inrDisplay: "₹499",
    usdDisplay: "$12.99",
    name: "75 AI Questions Vault",
    badge: "Power User",
    description: "75 non-expiring questions for year-round timing, career & relationship check-ins.",
  },
};

export const B2B_API_TIERS = [
  {
    id: "b2b_starter",
    name: "White-Label Dossier & API Starter",
    inrMonthly: "₹9,999/mo",
    usdMonthly: "$149/mo",
    quota: "1,000 Vector PDF / Chart API calls",
    features: [
      "REST JSON + Vector PDFKit endpoints",
      "Co-branded headers & custom domain links",
      "North Indian D-1 to D-60 & KP Sub-Lord JSON",
    ],
  },
  {
    id: "b2b_enterprise",
    name: "Enterprise & Astrologer Studio",
    inrMonthly: "Custom",
    usdMonthly: "Custom",
    quota: "10,000+ Vector PDFs & Dedicated SLA",
    features: [
      "Password-protected client PDF delivery",
      "Dedicated webhook fulfillment & analytics",
      "Custom Shastric rule weights & priority support",
    ],
  },
] as const;

export function isSupportedCurrency(currency: unknown): currency is SupportedCurrency {
  return currency === "INR" || currency === "USD";
}

export function normalizeCurrency(currency: unknown): SupportedCurrency {
  return currency === "USD" ? "USD" : "INR";
}

export function isPaidPlan(plan: unknown): plan is PaidPlanId {
  return plan === "premium" || plan === "elite";
}

export function isAiCreditPack(plan: unknown): plan is AiCreditPackId {
  return plan === "pack_10" || plan === "pack_30" || plan === "pack_75";
}

export function isPurchasablePlan(plan: unknown): plan is PurchasablePlanId {
  return isPaidPlan(plan) || isAiCreditPack(plan);
}

export function getCheckoutPlanConfig(
  plan: PurchasablePlanId,
  currency: SupportedCurrency = "INR"
): {
  plan: PurchasablePlanId;
  amount: number;
  currency: SupportedCurrency;
  isSubscription: boolean;
  creditsToAdd: number;
  name: string;
  description: string;
} {
  if (isAiCreditPack(plan)) {
    const pack = AI_CREDIT_PACKS[plan];
    return {
      plan,
      amount: currency === "USD" ? pack.usdCents : pack.inrPaise,
      currency,
      isSubscription: false,
      creditsToAdd: pack.credits,
      name: pack.name,
      description: pack.description,
    };
  }

  const sub = PAID_PLANS[plan];
  return {
    plan,
    amount: currency === "USD" ? sub.usdAmountCents : sub.amount,
    currency,
    isSubscription: true,
    creditsToAdd: 0,
    name: sub.name,
    description: sub.description,
  };
}

export function formatCurrencyAmount(minorUnits: number, currency: SupportedCurrency): string {
  if (currency === "USD") {
    return `$${(minorUnits / 100).toFixed(2)}`;
  }
  return `₹${Math.round(minorUnits / 100).toLocaleString("en-IN")}`;
}
