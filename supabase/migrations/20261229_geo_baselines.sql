-- Persistent GEO Share-of-Voice & competitor snapshots (shared between GitHub Actions, CLI and Vercel prod)
CREATE TABLE IF NOT EXISTS public.geo_baselines (
  client_id TEXT PRIMARY KEY,
  brand_name TEXT NOT NULL,
  site_url TEXT,
  measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  prompts_count INTEGER NOT NULL DEFAULT 0,
  successful_calls INTEGER NOT NULL DEFAULT 0,
  mentions_count INTEGER NOT NULL DEFAULT 0,
  overall_share_of_voice_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  previous_sov_pct NUMERIC(5,2),
  delta_pct NUMERIC(5,2),
  by_provider JSONB NOT NULL DEFAULT '[]'::jsonb,
  competitors JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.geo_baselines ENABLE ROW LEVEL SECURITY;

-- Public/anon cannot read or write; only service_role (server routes & GitHub Actions) accesses this table.
DROP POLICY IF EXISTS "Service role full access geo_baselines" ON public.geo_baselines;
CREATE POLICY "Service role full access geo_baselines"
  ON public.geo_baselines
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
