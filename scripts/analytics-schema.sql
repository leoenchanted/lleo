BEGIN;
SELECT pg_advisory_xact_lock(918326104);
CREATE SCHEMA IF NOT EXISTS gallery_analytics;
REVOKE ALL ON SCHEMA gallery_analytics FROM PUBLIC;

-- Keep existing counters if the first version was already initialized.
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'gallery_analytics_events', 'gallery_daily_visitors', 'gallery_daily_stats', 'gallery_photo_stats'
  ]
  LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL
       AND to_regclass(format('gallery_analytics.%I', table_name)) IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I SET SCHEMA gallery_analytics', table_name);
    END IF;
  END LOOP;
END;
$$;

CREATE TABLE IF NOT EXISTS gallery_analytics.gallery_analytics_events (
  id uuid PRIMARY KEY
);
CREATE TABLE IF NOT EXISTS gallery_analytics.gallery_daily_visitors (
  day date NOT NULL,
  visitor text NOT NULL,
  PRIMARY KEY (day, visitor)
);
CREATE TABLE IF NOT EXISTS gallery_analytics.gallery_daily_stats (
  day date PRIMARY KEY,
  views bigint NOT NULL,
  visitors bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS gallery_analytics.gallery_photo_stats (
  photo_id text PRIMARY KEY,
  opens bigint NOT NULL
);

ALTER TABLE gallery_analytics.gallery_analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_analytics.gallery_daily_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_analytics.gallery_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_analytics.gallery_photo_stats ENABLE ROW LEVEL SECURITY;

-- One lock per active write, held only for that write's transaction.
CREATE OR REPLACE FUNCTION gallery_analytics.try_write()
RETURNS boolean
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE first_slot integer := floor(random() * 100)::integer;
BEGIN
  FOR offset_slot IN 0..99 LOOP
    IF pg_try_advisory_xact_lock(918326105, (first_slot + offset_slot) % 100) THEN
      RETURN true;
    END IF;
  END LOOP;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION gallery_analytics.try_write() FROM PUBLIC;
COMMIT;
