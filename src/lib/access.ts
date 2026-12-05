export type SubscriptionTier = "free" | "premium" | "elite";

export type FeatureKey =
  | "basic_kundli"
  | "ai_chat"
  | "yogas"
  | "destiny"
  | "psychology"
  | "ashtakavarga"
  | "numerology"
  | "divisional"
  | "vastu"
  | "kundali_milan"
  | "lalkitab"
  | "shadbala"
  | "reports"
  | "family_charts"
  | "transit_ripple"
  | "marriage_timing"
  | "palmistry"
  | "transit_purchase"
  | "astro_sound"
  | "astro_tattoo"
  | "rectify"
  | "transits"
  | "jaimini"
  | "medical"
  | "special_lagnas"
  | "gemstone"
  | "remedy";

export const PLAN_LIMITS = {
  free: {
    aiQuestionsPerMonth: 5,
    savedCharts: 1,
    familyCharts: 0,
  },
  premium: {
    aiQuestionsPerMonth: null,
    savedCharts: 5,
    familyCharts: 5,
  },
  elite: {
    aiQuestionsPerMonth: null,
    savedCharts: null,
    familyCharts: null,
  },
} as const;

export const FEATURE_ACCESS: Record<FeatureKey, SubscriptionTier[]> = {
  basic_kundli: ["free", "premium", "elite"],
  ai_chat: ["free", "premium", "elite"],
  yogas: ["free", "premium", "elite"],
  destiny: ["premium", "elite"],
  psychology: ["premium", "elite"],
  ashtakavarga: ["premium", "elite"],
  numerology: ["premium", "elite"],
  divisional: ["elite"],
  vastu: ["elite"],
  kundali_milan: ["premium", "elite"],
  lalkitab: ["premium", "elite"],
  shadbala: ["premium", "elite"],
  reports: ["premium", "elite"],
  family_charts: ["elite"],
  transit_ripple: ["premium", "elite"],
  marriage_timing: ["elite"],
  palmistry: ["premium", "elite"],
  transit_purchase: ["premium", "elite"],
  astro_sound: ["elite"],
  astro_tattoo: ["elite"],
  rectify: ["elite"],
  transits: ["elite"],
  jaimini: ["elite"],
  medical: ["free", "premium", "elite"],
  special_lagnas: ["premium", "elite"],
  gemstone: ["premium", "elite"],
  remedy: ["premium", "elite"],
};

export const ELITE_EMAILS = new Set([
  "mukulpal9@gmail.com",
  "9palmukul@gmail.com",
  "prachi269pal@gmail.com",
  "anujkmrb97@gmail.com",
]);

export function isEliteEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  if (ELITE_EMAILS.has(normalized)) return true;

  // Dynamic override from environment variable (comma-separated list of emails)
  const envEmails = process.env.ELITE_EMAILS || process.env.NEXT_PUBLIC_ELITE_EMAILS || "";
  if (envEmails) {
    const list = envEmails.split(",").map((e) => e.trim().toLowerCase());
    if (list.includes(normalized)) return true;
  }
  return false;
}

export const ADMIN_EMAILS = new Set([
  "mukulpal9@gmail.com",
  "9palmukul@gmail.com",
]);

export function isAdminUser(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  if (ADMIN_EMAILS.has(normalized)) return true;
  const envAdmins = process.env.ADMIN_EMAILS || "";
  if (envAdmins) {
    const list = envAdmins.split(",").map((e) => e.trim().toLowerCase());
    if (list.includes(normalized)) return true;
  }
  return false;
}


export function normalizeTier(tier?: string | null, email?: string | null): SubscriptionTier {
  if (isFullAccessEnabled()) return "elite";
  if (email && (isEliteEmail(email) || isAdminUser(email))) return "elite";
  return tier === "premium" || tier === "elite" ? tier : "free";
}

export function isSubscriptionExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return false;
  return parsed <= Date.now();
}

export function resolveTrustedUserTier(params: {
  email?: string | null;
  appMetadata?: Record<string, unknown> | null;
  profileTier?: string | null;
  profileExpiresAt?: string | null;
}): SubscriptionTier {
  if (isFullAccessEnabled()) return "elite";
  if (params.email && (isEliteEmail(params.email) || isAdminUser(params.email))) return "elite";
  if (params.appMetadata?.subscription_tier === "elite") return "elite";

  const dbTier = normalizeTier(params.profileTier, params.email);
  if (dbTier !== "free" && isSubscriptionExpired(params.profileExpiresAt)) {
    return "free";
  }
  return dbTier;
}

export function isFullAccessEnabled() {
  return process.env.NEXT_PUBLIC_FULL_ACCESS_ENABLED === "true";
}

export const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  premium: 1,
  elite: 2,
};

export function canAccessTier(
  requiredTier: SubscriptionTier,
  userTier?: string | null,
  email?: string | null
): boolean {
  if (isFullAccessEnabled()) return true;
  if (email && (isEliteEmail(email) || isAdminUser(email))) return true;
  const normalized = normalizeTier(userTier, email);
  return TIER_RANK[normalized] >= TIER_RANK[requiredTier];
}

export function isBillingEnforced() {
  if (isFullAccessEnabled()) return false;
  return process.env.NEXT_PUBLIC_BILLING_ENFORCED !== "false";
}

export function canAccessFeature(feature: FeatureKey, tier?: string | null, email?: string | null) {
  if (isFullAccessEnabled()) return true;
  if (email && (isEliteEmail(email) || isAdminUser(email))) return true;
  return FEATURE_ACCESS[feature].includes(normalizeTier(tier, email));
}

export function shouldSoftGateFeature(feature: FeatureKey, tier?: string | null, email?: string | null) {
  if (email && (isEliteEmail(email) || isAdminUser(email))) return false;
  return !canAccessFeature(feature, tier, email) && !isBillingEnforced();
}

export function shouldBlockFeature(feature: FeatureKey, tier?: string | null, email?: string | null) {
  if (email && (isEliteEmail(email) || isAdminUser(email))) return false;
  return !canAccessFeature(feature, tier, email) && isBillingEnforced();
}

