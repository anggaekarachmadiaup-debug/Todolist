-- Migration: 001_create_tasks
-- Creates the tasks table, enables RLS, and sets up the anon access policy.

CREATE TABLE IF NOT EXISTS tasks (
  id          TEXT    PRIMARY KEY,
  title       TEXT    NOT NULL,
  description TEXT,
  "column"    TEXT    NOT NULL CHECK ("column" IN ('todo', 'doing', 'done')),
  created_at  BIGINT  NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allow_all_anon ON tasks;

CREATE POLICY allow_all_anon ON tasks
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
