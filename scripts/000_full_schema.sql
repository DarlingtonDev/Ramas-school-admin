-- Canonical one-shot schema setup for new environments.
-- Use this single script when bootstrapping a fresh database.
-- For existing databases already using incremental scripts, continue with 001..006.

-- 1) Core tables
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  school_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  uniform_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  surname TEXT,
  first_name TEXT,
  middle_name TEXT,
  date_of_birth DATE,
  age INTEGER,
  sex TEXT,
  religion TEXT,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  image_url TEXT,
  student_type TEXT NOT NULL CHECK (student_type IN ('new_intake', 'returning')),
  requires_uniform BOOLEAN NOT NULL DEFAULT FALSE,
  total_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  outstanding_balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
  guardian_name TEXT,
  guardian_phone TEXT,
  guardian_passport_url TEXT,
  student_passport_url TEXT,
  state_of_origin TEXT,
  local_government TEXT,
  town TEXT,
  last_school_attended TEXT,
  reason_for_leaving TEXT,
  has_disability BOOLEAN NOT NULL DEFAULT FALSE,
  disability_notes TEXT,
  father_name TEXT,
  father_occupation TEXT,
  father_office_address TEXT,
  father_phone TEXT,
  mother_name TEXT,
  mother_occupation TEXT,
  mother_office_address TEXT,
  mother_phone TEXT,
  residential_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2) Session/term tables
CREATE TABLE IF NOT EXISTS academic_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL UNIQUE,
  start_year INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

-- 3) Term links on core tables
ALTER TABLE classes ADD COLUMN IF NOT EXISTS term_id UUID;
ALTER TABLE students ADD COLUMN IF NOT EXISTS term_id UUID;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS term_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'classes_term_id_fkey') THEN
    ALTER TABLE classes
      ADD CONSTRAINT classes_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'students_term_id_fkey') THEN
    ALTER TABLE students
      ADD CONSTRAINT students_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_term_id_fkey') THEN
    ALTER TABLE payments
      ADD CONSTRAINT payments_term_id_fkey
      FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 4) Billing model
CREATE TABLE IF NOT EXISTS fee_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_new_intake_only BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_fee_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  fee_item_id UUID NOT NULL REFERENCES fee_items(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'class_fee_items_unique_link') THEN
    ALTER TABLE class_fee_items
      ADD CONSTRAINT class_fee_items_unique_link UNIQUE (term_id, class_id, fee_item_id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS bill_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_type TEXT NOT NULL CHECK (student_type IN ('new_intake', 'returning')),
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS student_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  bill_template_id UUID REFERENCES bill_templates(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_bill_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  student_bill_id UUID NOT NULL REFERENCES student_bills(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5) Indexes
CREATE INDEX IF NOT EXISTS idx_students_class_id ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);
CREATE INDEX IF NOT EXISTS idx_students_name ON students(name);
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_classes_term_id ON classes(term_id);
CREATE INDEX IF NOT EXISTS idx_students_term_id ON students(term_id);
CREATE INDEX IF NOT EXISTS idx_payments_term_id ON payments(term_id);
CREATE INDEX IF NOT EXISTS idx_term_events_term_id_start_date ON term_events(term_id, start_date);
CREATE INDEX IF NOT EXISTS idx_fee_items_term_id ON fee_items(term_id);
CREATE INDEX IF NOT EXISTS idx_class_fee_items_term_class ON class_fee_items(term_id, class_id);
CREATE INDEX IF NOT EXISTS idx_bill_templates_term_class_type ON bill_templates(term_id, class_id, student_type);
CREATE INDEX IF NOT EXISTS idx_student_bills_term_student ON student_bills(term_id, student_id);
CREATE INDEX IF NOT EXISTS idx_payment_bill_allocations_payment ON payment_bill_allocations(payment_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'classes_term_id_name_key') THEN
    ALTER TABLE classes
      ADD CONSTRAINT classes_term_id_name_key UNIQUE (term_id, name);
  END IF;
END $$;

-- 6) RLS + permissive policies
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE term_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_fee_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_bill_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'classes' AND policyname = 'Allow all operations on classes'
  ) THEN
    CREATE POLICY "Allow all operations on classes" ON classes FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'students' AND policyname = 'Allow all operations on students'
  ) THEN
    CREATE POLICY "Allow all operations on students" ON students FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payments' AND policyname = 'Allow all operations on payments'
  ) THEN
    CREATE POLICY "Allow all operations on payments" ON payments FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'academic_sessions' AND policyname = 'Allow all operations on academic_sessions'
  ) THEN
    CREATE POLICY "Allow all operations on academic_sessions" ON academic_sessions FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'terms' AND policyname = 'Allow all operations on terms'
  ) THEN
    CREATE POLICY "Allow all operations on terms" ON terms FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'term_events' AND policyname = 'Allow all operations on term_events'
  ) THEN
    CREATE POLICY "Allow all operations on term_events" ON term_events FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'fee_items' AND policyname = 'Allow all operations on fee_items'
  ) THEN
    CREATE POLICY "Allow all operations on fee_items" ON fee_items FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'class_fee_items' AND policyname = 'Allow all operations on class_fee_items'
  ) THEN
    CREATE POLICY "Allow all operations on class_fee_items" ON class_fee_items FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'bill_templates' AND policyname = 'Allow all operations on bill_templates'
  ) THEN
    CREATE POLICY "Allow all operations on bill_templates" ON bill_templates FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'student_bills' AND policyname = 'Allow all operations on student_bills'
  ) THEN
    CREATE POLICY "Allow all operations on student_bills" ON student_bills FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_bill_allocations' AND policyname = 'Allow all operations on payment_bill_allocations'
  ) THEN
    CREATE POLICY "Allow all operations on payment_bill_allocations" ON payment_bill_allocations FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

