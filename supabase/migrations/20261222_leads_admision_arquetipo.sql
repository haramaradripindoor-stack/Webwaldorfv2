-- Agrega columna arquetipo a leads_admision para el selector [L] ARQUETIPO FAMILIA en /admin/admisiones
ALTER TABLE IF EXISTS public.leads_admision
  ADD COLUMN IF NOT EXISTS arquetipo TEXT DEFAULT 'no_evaluado';
