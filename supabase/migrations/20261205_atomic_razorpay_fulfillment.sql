BEGIN;

-- A capture in the historical payments ledger is not proof that access was granted.
CREATE TABLE IF NOT EXISTS public.payment_fulfillments (
  provider_order_id text PRIMARY KEY,
  provider_payment_id text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL,
  credits_granted integer NOT NULL DEFAULT 0 CHECK (credits_granted >= 0),
  expires_at timestamptz,
  fulfilled_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_fulfillments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_fulfillments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.payment_fulfillments TO service_role;

CREATE INDEX IF NOT EXISTS payments_razorpay_order_idx
  ON public.payments (provider_order_id) WHERE provider = 'razorpay';

CREATE OR REPLACE FUNCTION public.fulfill_razorpay_order(
  p_order_id text,
  p_payment_id text,
  p_user_id uuid,
  p_plan text,
  p_amount integer,
  p_currency text,
  p_credits integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  receipt public.payment_fulfillments%ROWTYPE;
  pending_payment_id uuid;
  is_subscription boolean := p_plan IN ('premium', 'elite');
  is_credit_pack boolean := p_plan IN ('pack_10', 'pack_30', 'pack_75');
  subscription_expiry timestamptz;
  grant_time timestamptz := pg_catalog.now();
  purchased_expiry timestamptz := grant_time + INTERVAL '30 days';
BEGIN
  IF p_order_id IS NULL OR p_order_id NOT LIKE 'order\_%'
     OR p_payment_id IS NULL OR p_payment_id NOT LIKE 'pay\_%'
     OR p_user_id IS NULL OR p_amount IS NULL OR p_amount <= 0
     OR p_currency IS NULL OR p_currency !~ '^[A-Z]{3}$'
     OR p_plan IS NULL OR p_plan NOT IN (
       'premium', 'elite', 'pack_10', 'pack_30', 'pack_75', 'trial', 'express', 'consultation_live', 'one_time'
     )
     OR p_credits IS NULL OR
       (is_credit_pack AND p_credits <= 0) OR (NOT is_credit_pack AND p_credits <> 0)
  THEN
    RETURN pg_catalog.jsonb_build_object('status', 'order_conflict');
  END IF;

  -- Serializes webhook and browser verification for the same order.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('razorpay:' || p_order_id, 0));

  SELECT f.* INTO receipt
  FROM public.payment_fulfillments AS f
  WHERE f.provider_order_id = p_order_id;

  IF FOUND THEN
    IF receipt.provider_payment_id <> p_payment_id OR receipt.user_id <> p_user_id
       OR receipt.plan <> p_plan OR receipt.amount_paise <> p_amount OR receipt.currency <> p_currency
    THEN
      RETURN pg_catalog.jsonb_build_object('status', 'order_conflict');
    END IF;
    RETURN pg_catalog.jsonb_build_object('status', 'already_fulfilled', 'creditsAdded', 0, 'expiresAt', receipt.expires_at);
  END IF;

  -- Do not infer an entitlement from an older paid row. Prior versions could
  -- record it either before or after granting access, so it needs reconciliation.
  IF EXISTS (
    SELECT 1 FROM public.payments AS p
    WHERE p.provider = 'razorpay' AND p.provider_order_id = p_order_id
      AND p.status IN ('paid', 'refunded')
  ) THEN
    IF NOT is_credit_pack AND NOT is_subscription AND EXISTS (
      SELECT 1 FROM public.payments AS p
      WHERE p.provider = 'razorpay' AND p.provider_order_id = p_order_id
        AND p.status = 'paid' AND p.user_id = p_user_id
        AND p.provider_payment_id = p_payment_id
        AND p.currency = p_currency AND p.amount_paise = p_amount
        AND p.plan IN ('trial', 'express', 'consultation_live', 'one_time')
    ) THEN
      RETURN pg_catalog.jsonb_build_object('status', 'already_fulfilled', 'creditsAdded', 0);
    END IF;
    RETURN pg_catalog.jsonb_build_object('status', 'requires_reconciliation');
  END IF;

  SELECT p.id INTO pending_payment_id
  FROM public.payments AS p
  WHERE p.provider = 'razorpay' AND p.provider_order_id = p_order_id
    AND p.user_id = p_user_id AND p.plan = p_plan AND p.status = 'created'
    AND p.amount_paise = p_amount AND p.currency = p_currency
  ORDER BY p.created_at, p.id
  LIMIT 1
  FOR UPDATE;

  -- Both checkout paths record account orders before returning to the browser.
  IF (is_subscription OR is_credit_pack) AND pending_payment_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'requires_reconciliation');
  END IF;

  -- A unique payment ID must also be bound to a single order. A concurrent
  -- collision cannot reach the entitlement writes below.
  INSERT INTO public.payment_fulfillments (
    provider_order_id, provider_payment_id, user_id, plan, amount_paise, currency, credits_granted
  ) VALUES (
    p_order_id, p_payment_id, p_user_id, p_plan, p_amount, p_currency, p_credits
  ) ON CONFLICT (provider_payment_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('status', 'order_conflict');
  END IF;

  IF is_credit_pack THEN
    INSERT INTO public.profiles AS profile (id, ai_credits_balance, preferred_currency)
    VALUES (p_user_id, p_credits, p_currency)
    ON CONFLICT (id) DO UPDATE SET
      ai_credits_balance = profile.ai_credits_balance + EXCLUDED.ai_credits_balance,
      preferred_currency = EXCLUDED.preferred_currency,
      updated_at = grant_time;
  ELSIF is_subscription THEN
    INSERT INTO public.profiles AS profile (id, subscription_tier, subscription_expires_at, preferred_currency)
    VALUES (p_user_id, p_plan, purchased_expiry, p_currency)
    ON CONFLICT (id) DO UPDATE SET
      subscription_tier = CASE
        WHEN profile.subscription_tier = 'elite' AND profile.subscription_expires_at IS NULL THEN 'elite'
        ELSE EXCLUDED.subscription_tier
      END,
      subscription_expires_at = CASE
        WHEN profile.subscription_tier = 'elite' AND profile.subscription_expires_at IS NULL THEN NULL
        ELSE EXCLUDED.subscription_expires_at
      END,
      preferred_currency = EXCLUDED.preferred_currency,
      updated_at = grant_time
    RETURNING subscription_expires_at INTO subscription_expiry;

    UPDATE public.subscriptions SET
      plan = p_plan,
      status = 'active',
      expires_at = purchased_expiry
    WHERE provider = 'razorpay' AND provider_subscription_id = p_order_id AND user_id = p_user_id;

    IF NOT FOUND THEN
      INSERT INTO public.subscriptions (user_id, plan, status, provider, provider_subscription_id, started_at, expires_at)
      VALUES (p_user_id, p_plan, 'active', 'razorpay', p_order_id, grant_time, purchased_expiry);
    END IF;
  END IF;

  IF pending_payment_id IS NULL THEN
    INSERT INTO public.payments (user_id, plan, provider, provider_order_id, provider_payment_id, amount_paise, currency, status)
    VALUES (p_user_id, p_plan, 'razorpay', p_order_id, p_payment_id, p_amount, p_currency, 'paid');
  ELSE
    UPDATE public.payments
    SET provider_payment_id = p_payment_id, status = 'paid'
    WHERE id = pending_payment_id;
  END IF;

  UPDATE public.payment_fulfillments
  SET expires_at = subscription_expiry
  WHERE provider_order_id = p_order_id;

  RETURN pg_catalog.jsonb_build_object('status', 'applied', 'creditsAdded', p_credits, 'expiresAt', subscription_expiry);
END;
$$;

REVOKE ALL ON FUNCTION public.fulfill_razorpay_order(text, text, uuid, text, integer, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_razorpay_order(text, text, uuid, text, integer, text, integer)
  TO service_role;

-- An AI response finishing during a purchase must debit the current balance,
-- rather than overwriting it with a previously read balance.
CREATE OR REPLACE FUNCTION public.consume_ai_credit(p_user_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.profiles
  SET ai_credits_balance = ai_credits_balance - 1, updated_at = pg_catalog.now()
  WHERE id = p_user_id AND ai_credits_balance > 0
  RETURNING ai_credits_balance;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_credit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_credit(uuid) TO service_role;

COMMIT;
