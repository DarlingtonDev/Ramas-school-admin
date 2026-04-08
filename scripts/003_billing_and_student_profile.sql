-- Extended student profile + billing model.
-- Run after scripts/001_create_tables.sql and scripts/002_term_tables.sql.

-- 1) Enrich students profile fields
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_phone TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_passport_url TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS student_passport_url TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS state_of_origin TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS local_government TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS has_disability BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS disability_notes TEXT;

-- 2) Bill templates by class + term + student type
CREATE TABLE IF NOT EXISTS bill_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_type TEXT NOT NULL CHECK (student_type IN ('new_intake', 'returning')),
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bill_templates_term_class_type
  ON bill_templates(term_id, class_id, student_type);

-- Prevent duplicate bill names per class/term/type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bill_templates_unique_scope_name'
  ) THEN
    ALTER TABLE bill_templates
      ADD CONSTRAINT bill_templates_unique_scope_name
      UNIQUE (term_id, class_id, student_type, name);
  END IF;
END $$;

-- 3) Student-level bills (snapshot of assigned bills)
CREATE TABLE IF NOT EXISTS student_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  bill_template_id UUID REFERENCES bill_templates(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_bills_term_student
  ON student_bills(term_id, student_id);

-- 4) Optional allocation table for advanced payment/bill analytics
CREATE TABLE IF NOT EXISTS payment_bill_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  student_bill_id UUID NOT NULL REFERENCES student_bills(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_bill_allocations_payment
  ON payment_bill_allocations(payment_id);

-- 5) RLS + permissive policies for new tables
ALTER TABLE bill_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_bill_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'bill_templates'
      AND policyname = 'Allow all operations on bill_templates'
  ) THEN
    CREATE POLICY "Allow all operations on bill_templates"
      ON bill_templates FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'student_bills'
      AND policyname = 'Allow all operations on student_bills'
  ) THEN
    CREATE POLICY "Allow all operations on student_bills"
      ON student_bills FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'payment_bill_allocations'
      AND policyname = 'Allow all operations on payment_bill_allocations'
  ) THEN
    CREATE POLICY "Allow all operations on payment_bill_allocations"
      ON payment_bill_allocations FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

