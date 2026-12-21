-- LIDR Admin Standard v2 — Migración aditiva e idempotente para Webwaldorfv2
-- Cubre: autoría editorial, Bot Insights AEO, UX Analytics sin session replay,
-- persistencia de contacto y flujo Draft -> Publish -> Rollback en Portada.

ALTER TABLE IF EXISTS public.noticias
  ADD COLUMN IF NOT EXISTS author TEXT;

CREATE TABLE IF NOT EXISTS public.ai_bot_crawls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_name TEXT NOT NULL,
  path TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_bot_crawls_created_at
  ON public.ai_bot_crawls (created_at DESC);

ALTER TABLE public.ai_bot_crawls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_ai_bot_crawls" ON public.ai_bot_crawls;
CREATE POLICY "service_role_all_ai_bot_crawls"
  ON public.ai_bot_crawls FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  path TEXT NOT NULL,
  label TEXT,
  scroll_depth INTEGER,
  viewport_height INTEGER,
  ai_referrer TEXT,
  utm_source TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_analytics_events" ON public.analytics_events;
CREATE POLICY "service_role_all_analytics_events"
  ON public.analytics_events FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  ai_referrer TEXT,
  utm_source TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_contact_messages" ON public.contact_messages;
CREATE POLICY "service_role_all_contact_messages"
  ON public.contact_messages FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.homepage_content_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'published',
  saved_by TEXT,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_homepage_content_history_created_at
  ON public.homepage_content_history (created_at DESC);

ALTER TABLE public.homepage_content_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_homepage_content_history" ON public.homepage_content_history;
CREATE POLICY "service_role_all_homepage_content_history"
  ON public.homepage_content_history FOR ALL TO service_role
  USING (true) WITH CHECK (true);
