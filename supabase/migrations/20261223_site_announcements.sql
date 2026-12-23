CREATE TABLE IF NOT EXISTS public.site_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  badge TEXT DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  image_url TEXT DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'modal' CHECK (mode IN ('bar', 'modal', 'both')),
  scope TEXT NOT NULL DEFAULT 'global' CHECK (scope IN ('global', 'routes')),
  routes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  frequency TEXT NOT NULL DEFAULT 'once_day' CHECK (frequency IN ('always', 'once_session', 'once_day', 'every_n_days', 'once_ever')),
  frequency_days INTEGER NOT NULL DEFAULT 3,
  delay_seconds INTEGER NOT NULL DEFAULT 1,
  cta_label TEXT DEFAULT '',
  cta_href TEXT DEFAULT '',
  dismiss_label TEXT DEFAULT 'Cerrar',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.site_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active announcements" ON public.site_announcements;
CREATE POLICY "Public read active announcements"
  ON public.site_announcements
  FOR SELECT
  USING (is_active = true);
