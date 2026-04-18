-- Production RLS hardening.
-- Run AFTER schema scripts (000 or 001..006).
-- This removes permissive "allow all" policies and enforces authenticated access.

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'classes',
      'students',
      'payments',
      'academic_sessions',
      'terms',
      'term_events',
      'fee_items',
      'class_fee_items',
      'bill_templates',
      'student_bills',
      'payment_bill_allocations'
    ])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Drop old permissive policies when present.
DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN
    SELECT tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname ILIKE 'Allow all operations on %'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p.policyname, p.tablename);
  END LOOP;
END $$;

-- Authenticated users can read/write. This is safer than public-open policies.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='classes' AND policyname='Authenticated access on classes') THEN
    CREATE POLICY "Authenticated access on classes" ON classes FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='students' AND policyname='Authenticated access on students') THEN
    CREATE POLICY "Authenticated access on students" ON students FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='payments' AND policyname='Authenticated access on payments') THEN
    CREATE POLICY "Authenticated access on payments" ON payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='academic_sessions' AND policyname='Authenticated access on academic_sessions') THEN
    CREATE POLICY "Authenticated access on academic_sessions" ON academic_sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='terms' AND policyname='Authenticated access on terms') THEN
    CREATE POLICY "Authenticated access on terms" ON terms FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='term_events' AND policyname='Authenticated access on term_events') THEN
    CREATE POLICY "Authenticated access on term_events" ON term_events FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='fee_items' AND policyname='Authenticated access on fee_items') THEN
    CREATE POLICY "Authenticated access on fee_items" ON fee_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='class_fee_items' AND policyname='Authenticated access on class_fee_items') THEN
    CREATE POLICY "Authenticated access on class_fee_items" ON class_fee_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='bill_templates' AND policyname='Authenticated access on bill_templates') THEN
    CREATE POLICY "Authenticated access on bill_templates" ON bill_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='student_bills' AND policyname='Authenticated access on student_bills') THEN
    CREATE POLICY "Authenticated access on student_bills" ON student_bills FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='payment_bill_allocations' AND policyname='Authenticated access on payment_bill_allocations') THEN
    CREATE POLICY "Authenticated access on payment_bill_allocations" ON payment_bill_allocations FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
