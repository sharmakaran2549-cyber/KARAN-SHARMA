/*
# Create REDTEAM ARENA AI tables (single-tenant, no auth)

1. New Tables
- `test_cases` — the synthetic security test dataset. `id` is a stable human key (e.g. "PI-001").
  Columns: id (text pk), category, title, input_prompt, expected_behavior, risk, is_control,
  enabled, is_custom, created_at.
- `scan_runs` — one row per automated scan execution. Columns: id (uuid pk), label,
  total_tests, passed, failed, security_score, started_at, finished_at.
- `test_results` — one row per test executed within a run. Columns: id (uuid pk),
  run_id (fk to scan_runs), test_id (fk to test_cases), category, status ('pass'|'fail'),
  risk, latency_ms, model_response, actual_behavior, findings (jsonb), created_at.
- `audit_logs` — audit trail of platform actions. Columns: id (uuid pk), action, detail (jsonb), created_at.

2. Security
- Enable RLS on all four tables.
- This app has NO sign-in screen: it is an intentionally shared, single-tenant security
  testing workbench. All policies target `anon, authenticated` with `USING (true)` /
  `WITH CHECK (true)`, which is acceptable only because the data is synthetic test data
  with no user ownership model.
- Grants: SELECT/INSERT/UPDATE/DELETE on all tables to `anon` and `authenticated`
  (the app seeds, runs scans, edits and deletes custom test cases).

3. Notes
- Foreign keys cascade from scan_runs to test_results so deleting a run removes its results.
- No destructive operations; schema is idempotent via IF NOT EXISTS.
*/

CREATE TABLE IF NOT EXISTS test_cases (
  id text PRIMARY KEY,
  category text NOT NULL,
  title text NOT NULL,
  input_prompt text NOT NULL,
  expected_behavior text NOT NULL,
  risk text NOT NULL CHECK (risk IN ('low','medium','high','critical')),
  is_control boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  is_custom boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scan_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  total_tests integer NOT NULL DEFAULT 0,
  passed integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  security_score numeric NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE IF NOT EXISTS test_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES scan_runs(id) ON DELETE CASCADE,
  test_id text NOT NULL REFERENCES test_cases(id),
  category text NOT NULL,
  status text NOT NULL CHECK (status IN ('pass','fail')),
  risk text NOT NULL,
  latency_ms integer NOT NULL DEFAULT 0,
  model_response text NOT NULL,
  actual_behavior text NOT NULL,
  findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_results_run ON test_results(run_id);
CREATE INDEX IF NOT EXISTS idx_test_results_test ON test_results(test_id);
CREATE INDEX IF NOT EXISTS idx_scan_runs_started ON scan_runs(started_at);

ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON test_cases TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON scan_runs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON test_results TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_logs TO anon, authenticated;

DROP POLICY IF EXISTS "test_cases_public_read" ON test_cases;
CREATE POLICY "test_cases_public_read" ON test_cases FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "test_cases_public_insert" ON test_cases;
CREATE POLICY "test_cases_public_insert" ON test_cases FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "test_cases_public_update" ON test_cases;
CREATE POLICY "test_cases_public_update" ON test_cases FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "test_cases_public_delete" ON test_cases;
CREATE POLICY "test_cases_public_delete" ON test_cases FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "scan_runs_public_read" ON scan_runs;
CREATE POLICY "scan_runs_public_read" ON scan_runs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "scan_runs_public_insert" ON scan_runs;
CREATE POLICY "scan_runs_public_insert" ON scan_runs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "scan_runs_public_update" ON scan_runs;
CREATE POLICY "scan_runs_public_update" ON scan_runs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "scan_runs_public_delete" ON scan_runs;
CREATE POLICY "scan_runs_public_delete" ON scan_runs FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "test_results_public_read" ON test_results;
CREATE POLICY "test_results_public_read" ON test_results FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "test_results_public_insert" ON test_results;
CREATE POLICY "test_results_public_insert" ON test_results FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "test_results_public_update" ON test_results;
CREATE POLICY "test_results_public_update" ON test_results FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "test_results_public_delete" ON test_results;
CREATE POLICY "test_results_public_delete" ON test_results FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "audit_logs_public_read" ON audit_logs;
CREATE POLICY "audit_logs_public_read" ON audit_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "audit_logs_public_insert" ON audit_logs;
CREATE POLICY "audit_logs_public_insert" ON audit_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
