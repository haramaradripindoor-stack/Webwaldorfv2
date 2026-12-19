-- LIDR Admin Standard v1 — Migración aditiva e idempotente para Webwaldorfv2
-- Ejecutar manualmente en Supabase SQL Editor cuando Felipe autorice.
-- No altera ni elimina columnas existentes.

ALTER TABLE IF EXISTS public.noticias
  ADD COLUMN IF NOT EXISTS last_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT;

ALTER TABLE IF EXISTS public.leads_admision
  ADD COLUMN IF NOT EXISTS ai_referrer TEXT,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT;

CREATE INDEX IF NOT EXISTS idx_leads_admision_ai_referrer
  ON public.leads_admision (ai_referrer)
  WHERE ai_referrer IS NOT NULL;
