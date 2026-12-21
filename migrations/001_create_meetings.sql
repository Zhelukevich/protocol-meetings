CREATE TABLE meetings (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  report jsonb NOT NULL
);

CREATE INDEX meetings_history_idx ON meetings (created_at DESC, id DESC);
