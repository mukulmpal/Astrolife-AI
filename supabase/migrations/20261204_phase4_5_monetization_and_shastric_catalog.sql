-- ==============================================================================
-- Migration: 20261204_phase4_5_monetization_and_shastric_catalog.sql
-- Phase 4 & 5: Non-expiring AI Credit Packs, Multi-currency billing fields,
-- Remedy Streak persistence, and Future Shastric Modules DB catalog.
-- ==============================================================================

BEGIN;

-- 1. Profiles: Non-expiring AI Credit Balance & Preferred Currency (INR / USD)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS ai_credits_balance integer NOT NULL DEFAULT 0 CHECK (ai_credits_balance >= 0),
  ADD COLUMN IF NOT EXISTS preferred_currency text NOT NULL DEFAULT 'INR';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_preferred_currency_check'
      and conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_preferred_currency_check
      CHECK (preferred_currency IN ('INR', 'USD'));
  END IF;
END $$;

-- 2. Payments: Allow AI Credit Packs & Pay-Per-Report / Consultation SKUs
DO $$
DECLARE
  constraint_row record;
BEGIN
  FOR constraint_row IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.payments'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%plan%'
  LOOP
    EXECUTE format('ALTER TABLE public.payments DROP CONSTRAINT %I', constraint_row.conname);
  END LOOP;

  ALTER TABLE public.payments
    ADD CONSTRAINT payments_plan_check
    CHECK (plan IN (
      'premium', 'elite',
      'pack_10', 'pack_30', 'pack_75',
      'trial', 'express', 'consultation_live', 'one_time'
    ));
END $$;

-- 3. Default PDF engine metadata on new audit logs -> pdfkit-unified
ALTER TABLE public.report_generation_logs
  ALTER COLUMN pdf_engine SET DEFAULT 'pdfkit-unified';

-- 4. Remedy Streaks Table (7-day & ongoing habit loop)
CREATE TABLE IF NOT EXISTS public.remedy_streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chart_key text NOT NULL,
  streak_date date NOT NULL,
  completed_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chart_key, streak_date)
);

CREATE INDEX IF NOT EXISTS idx_remedy_streaks_user_date
  ON public.remedy_streaks (user_id, streak_date DESC);

ALTER TABLE public.remedy_streaks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own remedy streaks" ON public.remedy_streaks;
CREATE POLICY "Users can manage own remedy streaks"
  ON public.remedy_streaks
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role full access on remedy streaks" ON public.remedy_streaks;
CREATE POLICY "Service role full access on remedy streaks"
  ON public.remedy_streaks
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. Future Shastric Modules Catalog (DB-only roadmap registry for Phase 5+)
CREATE TABLE IF NOT EXISTS public.shastric_module_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key text NOT NULL UNIQUE,
  display_name text NOT NULL,
  sanskrit_name text,
  tradition text NOT NULL,
  classical_source text NOT NULL,
  priority_tier text NOT NULL CHECK (priority_tier IN ('P1', 'P2', 'P3')),
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_development', 'beta', 'active')),
  is_enabled boolean NOT NULL DEFAULT false,
  required_tier text NOT NULL DEFAULT 'elite' CHECK (required_tier IN ('free', 'premium', 'elite')),
  chart_style_supported text NOT NULL DEFAULT 'north_indian',
  summary text NOT NULL,
  spec_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shastric_catalog_status_priority
  ON public.shastric_module_catalog (status, priority_tier);

ALTER TABLE public.shastric_module_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read shastric module catalog" ON public.shastric_module_catalog;
CREATE POLICY "Public read shastric module catalog"
  ON public.shastric_module_catalog
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Service role manage shastric module catalog" ON public.shastric_module_catalog;
CREATE POLICY "Service role manage shastric module catalog"
  ON public.shastric_module_catalog
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

INSERT INTO public.shastric_module_catalog (
  module_key,
  display_name,
  sanskrit_name,
  tradition,
  classical_source,
  priority_tier,
  status,
  is_enabled,
  required_tier,
  chart_style_supported,
  summary,
  spec_metadata
) VALUES
  (
    'yogini_dasha',
    'Yogini Dasha System',
    'योगिनी दशा (36-Year Cycle)',
    'Parashari',
    'Brihat Parashara Hora Shastra Ch. 46 / Rudrayamala Tantra',
    'P2',
    'planned',
    false,
    'premium',
    'north_indian',
    '8-Yogini 36-year cyclic lunar dasha starting from Moon Janma Nakshatra remainder mod 8 for rapid event timing confirmation.',
    '{"cycle_years": 36, "yoginis": ["Mangala", "Pingala", "Dhanya", "Bhramari", "Bhadrika", "Ulka", "Siddha", "Sankata"]}'::jsonb
  ),
  (
    'narayana_dasha',
    'Narayana Dasha (Padakrama)',
    'नारायण दशा (राशि आधारित)',
    'Jaimini',
    'Jaimini Upadesha Sutras / BPHS Padakrama Dasha',
    'P2',
    'planned',
    false,
    'elite',
    'north_indian',
    'Sign-based progression dasha taking the stronger of Lagna/7th with dual Chara/Sthira duration rules for timing external worldly events.',
    '{"base": "stronger_of_lagna_or_7th", "subdivisions": ["D1", "D9", "D10"]}'::jsonb
  ),
  (
    'tajika_varshaphal',
    'Tajika Varshaphal (Solar Return)',
    'ताजिक वर्षफल एवं मुन्था',
    'Tajika',
    'Tajika Nilakanthi',
    'P2',
    'planned',
    false,
    'elite',
    'north_indian',
    'Annual solar-return chart with Muntha placement, Varsheshvara (Year Lord), Panchavargiya Bala, and 16 Tajika Yogas (Ithasala/Easrafa).',
    '{"components": ["Muntha", "Varsheshvara", "Sahams", "PanchavargiyaBala", "MuddaDasha"]}'::jsonb
  ),
  (
    'graha_yuddha',
    'Graha Yuddha (Planetary War)',
    'ग्रह युद्ध',
    'Siddhanta / Parashari',
    'Surya Siddhanta / Brihat Samhita',
    'P2',
    'planned',
    false,
    'premium',
    'north_indian',
    'Detects true planetary war when two Tara Grahas (Mars–Saturn) fall within 1 degree of longitude and evaluates victor vs vanquished Bala adjustment.',
    '{"orb_deg": 1.0, "eligible_planets": ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"]}'::jsonb
  ),
  (
    'prastara_ashtakavarga',
    'Prastara Ashtakavarga & Kakshya Breakdown',
    'प्रस्तार अष्टकवर्ग (कक्ष्य)',
    'Parashari',
    'Brihat Parashara Hora Shastra Ch. 66–72',
    'P2',
    'planned',
    false,
    'elite',
    'north_indian',
    'Full 8-Kakshya (3°45'' per slice) contributor matrix showing exact transit degree activation inside each sign.',
    '{"kakshyas_per_sign": 8, "kakshya_deg": 3.75}'::jsonb
  ),
  (
    'true_node_raman_ayanamsha',
    'True Node & Raman Ayanamsha Toggle',
    'स्पष्ट राहु-केतु एवं रमण अयनांश',
    'Astronomical Ephemeris',
    'B.V. Raman / Swiss & Moshier Astronomical Standards',
    'P3',
    'planned',
    false,
    'premium',
    'north_indian',
    'Adds optional True Lunar Node (Spashta Rahu/Ketu) and B.V. Raman / KP New Ayanamsha configuration presets.',
    '{"ayanamsha_presets": ["lahiri", "raman", "kp_new"], "node_modes": ["mean", "true"]}'::jsonb
  )
ON CONFLICT (module_key) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  sanskrit_name = EXCLUDED.sanskrit_name,
  tradition = EXCLUDED.tradition,
  classical_source = EXCLUDED.classical_source,
  priority_tier = EXCLUDED.priority_tier,
  chart_style_supported = EXCLUDED.chart_style_supported,
  summary = EXCLUDED.summary,
  spec_metadata = EXCLUDED.spec_metadata,
  updated_at = now();

COMMIT;
