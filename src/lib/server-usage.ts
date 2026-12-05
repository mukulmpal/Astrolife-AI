import { isBillingEnforced, isEliteEmail, isFullAccessEnabled, PLAN_LIMITS, resolveTrustedUserTier } from "@/lib/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ServerUsageState = {
  allowed: boolean;
  authenticated: boolean;
  dbAvailable: boolean;
  enforced: boolean;
  tier: string;
  used: number;
  left: number | null;
  limit: number | null;
  creditsBalance?: number;
  reason?: string;
};

function getUsagePeriodKey(date = new Date()) {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

function isPaidTier(tier?: string | null) {
  return tier === "premium" || tier === "elite";
}

export async function getServerAiUsageState(): Promise<ServerUsageState> {
  const enforced = isBillingEnforced();
  const limit = PLAN_LIMITS.free.aiQuestionsPerMonth;

  if (isFullAccessEnabled()) {
    return {
      allowed: true,
      authenticated: true,
      dbAvailable: false,
      enforced: false,
      tier: "elite",
      used: 0,
      left: null,
      limit: null,
      reason: "temporary_full_access",
    };
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return {
        allowed: true,
        authenticated: false,
        dbAvailable: false,
        enforced: false,
        tier: "free",
        used: 0,
        left: limit,
        limit,
        reason: "anonymous_testing",
      };
    }

    const isElite = (user.email && isEliteEmail(user.email)) ||
      user.app_metadata?.subscription_tier === "elite";

    if (isElite) {
      return {
        allowed: true,
        authenticated: true,
        dbAvailable: true,
        enforced,
        tier: "elite",
        used: 0,
        left: null,
        limit: null,
      };
    }

    let creditsBalance = 0;
    const { data: profileWithCredits, error: profileCreditsErr } = await supabase
      .from("profiles")
      .select("subscription_tier,subscription_expires_at,ai_credits_balance")
      .eq("id", user.id)
      .maybeSingle();

    let profile: { subscription_tier?: string | null; subscription_expires_at?: string | null } | null = profileWithCredits;
    if (profileCreditsErr) {
      const { data: fallbackProfile } = await supabase
        .from("profiles")
        .select("subscription_tier,subscription_expires_at")
        .eq("id", user.id)
        .maybeSingle();
      profile = fallbackProfile;
    } else if (typeof profileWithCredits?.ai_credits_balance === "number") {
      creditsBalance = Math.max(0, profileWithCredits.ai_credits_balance);
    }

    let tier: string = resolveTrustedUserTier({
      email: user.email,
      appMetadata: user.app_metadata as Record<string, unknown> | undefined,
      profileTier: typeof profile?.subscription_tier === "string" ? profile.subscription_tier : null,
      profileExpiresAt: typeof profile?.subscription_expires_at === "string" ? profile.subscription_expires_at : null,
    });
    if (!profile) {
      await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          name: user.user_metadata?.name ?? user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "AstroLife User",
          subscription_tier: "free",
        }, { onConflict: "id", ignoreDuplicates: true });
      tier = "free";
    }

    if (isPaidTier(tier)) {
      return {
        allowed: true,
        authenticated: true,
        dbAvailable: true,
        enforced,
        tier,
        used: 0,
        left: null,
        limit: null,
      };
    }

    const { data, error } = await supabase
      .from("usage_limits")
      .select("ai_questions_used")
      .eq("user_id", user.id)
      .eq("period_key", getUsagePeriodKey())
      .maybeSingle();

    if (error) {
      return {
        allowed: !enforced,
        authenticated: true,
        dbAvailable: false,
        enforced,
        tier,
        used: 0,
        left: limit,
        limit,
        reason: "usage_table_unavailable",
      };
    }

    const used = typeof data?.ai_questions_used === "number" ? data.ai_questions_used : 0;
    const left = Math.max(limit - used, 0);
    const hasAccess = !enforced || left > 0 || creditsBalance > 0;

    return {
      allowed: hasAccess,
      authenticated: true,
      dbAvailable: true,
      enforced,
      tier,
      used,
      left,
      limit,
      creditsBalance,
      reason: enforced && left <= 0 && creditsBalance <= 0 ? "free_limit_reached" : undefined,
    };
  } catch (error) {
    console.warn("Server usage check skipped:", error);
    return {
      allowed: !enforced,
      authenticated: false,
      dbAvailable: false,
      enforced,
      tier: "free",
      used: 0,
      left: limit,
      limit,
      reason: "usage_check_failed",
    };
  }
}

export async function incrementServerAiUsage(state: ServerUsageState): Promise<ServerUsageState & { trackedOnServer: boolean }> {
  if (!state.authenticated || !state.dbAvailable || isPaidTier(state.tier)) {
    return { ...state, trackedOnServer: false };
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ...state, trackedOnServer: false };

    const periodKey = getUsagePeriodKey();
    const { data: existing } = await supabase
      .from("usage_limits")
      .select("id,ai_questions_used")
      .eq("user_id", user.id)
      .eq("period_key", periodKey)
      .maybeSingle();

    const nextUsed = (typeof existing?.ai_questions_used === "number" ? existing.ai_questions_used : 0) + 1;

    if (existing?.id) {
      await supabase
        .from("usage_limits")
        .update({ ai_questions_used: nextUsed, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("usage_limits")
        .insert({ user_id: user.id, period_key: periodKey, ai_questions_used: nextUsed });
    }

    // If monthly free quota was already exhausted, deduct 1 non-expiring credit
    const monthlyLimit = state.limit ?? PLAN_LIMITS.free.aiQuestionsPerMonth;
    let nextCreditsBalance = state.creditsBalance ?? 0;
    if (nextUsed > monthlyLimit && nextCreditsBalance > 0) {
      const { data, error } = await createAdminClient().rpc("consume_ai_credit", { p_user_id: user.id });
      if (error) throw error;
      nextCreditsBalance = typeof data === "number" ? data : 0;
    }

    const left = state.limit === null ? null : Math.max(state.limit - nextUsed, 0);

    return {
      ...state,
      used: nextUsed,
      left,
      creditsBalance: nextCreditsBalance,
      trackedOnServer: true,
    };
  } catch (error) {
    console.warn("Server usage increment skipped:", error);
    return { ...state, trackedOnServer: false };
  }
}
