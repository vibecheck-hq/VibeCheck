ALTER TABLE decode_jobs
  ADD COLUMN IF NOT EXISTS raw_point_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS kinematic_vector jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS diagnostic_output jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS input_modality text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS fallback_heuristics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days');

CREATE TABLE IF NOT EXISTS processed_stripe_events (
  stripe_event_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE processed_stripe_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON processed_stripe_events TO service_role;
