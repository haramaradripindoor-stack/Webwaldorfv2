CREATE TABLE IF NOT EXISTS public.site_pages_content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'text',
  page_path TEXT NOT NULL DEFAULT '/',
  label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

ALTER TABLE public.site_pages_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site_pages_content" ON public.site_pages_content;
CREATE POLICY "Public read site_pages_content"
  ON public.site_pages_content
  FOR SELECT
  USING (true);
