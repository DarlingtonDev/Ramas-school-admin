-- Term/session schema for term-scoped school management.
-- This file is intended to be run after `scripts/001_create_tables.sql`.

-- 1) Academic sessions
CREATE TABLE IF NOT EXISTS academic_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL UNIQUE,
  start_year INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2) Terms (First/Second/Third)
CREATE TABLE IF NOT EXISTS terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES academic_sessions(id) ON DELETE CASCADE,
  term_number SMALLINT NOT NULL CHECK (term_number BETWEEN 1 AND 3),
  name TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (session_id, term_number)
);

-- 3) Calendar events for a given term
CREATE TABLE IF NOT EXISTS term_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'term_start',
      'mid_term_break',
      'exam',
      'holiday',
      'end_of_term',
      'custom'
    )
  ),
  title TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_term_events_term_id_start_date
  ON term_events (term_id, start_date);

-- Enable RLS
ALTER TABLE academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE term_events ENABLE ROW LEVEL SECURITY;

-- Permissive policies (single-admin setup). Replace with role-based rules later.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'academic_sessions'
      AND policyname = 'Allow all operations on academic_sessions'
  ) THEN
    CREATE POLICY "Allow all operations on academic_sessions"
      ON academic_sessions FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'terms'
      AND policyname = 'Allow all operations on terms'
  ) THEN
    CREATE POLICY "Allow all operations on terms"
      ON terms FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'term_events'
      AND policyname = 'Allow all operations on term_events'
  ) THEN
    CREATE POLICY "Allow all operations on term_events"
      ON term_events FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 4) Add term_id to existing tables (keep inserts working via legacy defaults)
ALTER TABLE classes ADD COLUMN IF NOT EXISTS term_id UUID;
ALTER TABLE students ADD COLUMN IF NOT EXISTS term_id UUID;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS term_id UUID;

DO $$
DECLARE
  legacy_session_id UUID;
  legacy_term_id UUID;
  now_year INTEGER := EXTRACT(YEAR FROM NOW())::INTEGER;
BEGIN
  -- Ensure legacy session exists
  SELECT id INTO legacy_session_id
  FROM academic_sessions
  WHERE label = 'Legacy Session'
  LIMIT 1;

  IF legacy_session_id IS NULL THEN
    INSERT INTO academic_sessions (label, start_year)
    VALUES ('Legacy Session', now_year)
    RETURNING id INTO legacy_session_id;
  END IF;

  -- Ensure legacy Term 1 exists
  SELECT id INTO legacy_term_id
  FROM terms
  WHERE session_id = legacy_session_id
    AND term_number = 1
  LIMIT 1;

  IF legacy_term_id IS NULL THEN
    INSERT INTO terms (session_id, term_number, name)
    VALUES (legacy_session_id, 1, 'Legacy First Term')
    RETURNING id INTO legacy_term_id;
  END IF;

  -- Backfill existing rows
  UPDATE classes
  SET term_id = legacy_term_id
  WHERE term_id IS NULL;

  UPDATE students
  SET term_id = legacy_term_id
  WHERE term_id IS NULL;

  UPDATE payments
  SET term_id = legacy_term_id
  WHERE term_id IS NULL;

  -- So older code paths (inserting without term_id) still work.
  EXECUTE format('ALTER TABLE classes ALTER COLUMN term_id SET DEFAULT %L', legacy_term_id);
  EXECUTE format('ALTER TABLE students ALTER COLUMN term_id SET DEFAULT %L', legacy_term_id);
  EXECUTE format('ALTER TABLE payments ALTER COLUMN term_id SET DEFAULT %L', legacy_term_id);

  -- Enforce non-null now that we have backfilled + defaults.
  EXECUTE 'ALTER TABLE classes ALTER COLUMN term_id SET NOT NULL';
  EXECUTE 'ALTER TABLE students ALTER COLUMN term_id SET NOT NULL';
  EXECUTE 'ALTER TABLE payments ALTER COLUMN term_id SET NOT NULL';
END $$;

-- 5) Foreign keys and indexes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classes_term_id_fkey'
  ) THEN
    ALTER TABLE classes
      ADD CONSTRAINT classes_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'students_term_id_fkey'
  ) THEN
    ALTER TABLE students
      ADD CONSTRAINT students_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payments_term_id_fkey'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT payments_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_classes_term_id ON classes(term_id);
CREATE INDEX IF NOT EXISTS idx_students_term_id ON students(term_id);
CREATE INDEX IF NOT EXISTS idx_payments_term_id ON payments(term_id);

-- Optional: uniqueness so the same class name doesn't collide within the same term.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classes_term_id_name_key'
  ) THEN
    ALTER TABLE classes
      ADD CONSTRAINT classes_term_id_name_key UNIQUE (term_id, name);
  END IF;
END $$;

