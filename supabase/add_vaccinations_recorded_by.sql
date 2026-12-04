-- The app records who logged each vaccination, but the original health_tables.sql
-- definition did not include that column. Apply this after health_tables.sql.
-- IF NOT EXISTS keeps it safe on projects that already added the column.
ALTER TABLE public.vaccinations
  ADD COLUMN IF NOT EXISTS recorded_by UUID REFERENCES public.profiles(id);
