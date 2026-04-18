-- Consolidate fee/profile schema into one canonical state.
-- Run this after scripts/001..005 on existing projects.

-- Monetary columns should support decimals everywhere.
ALTER TABLE classes
  ALTER COLUMN school_fee TYPE NUMERIC(12, 2) USING school_fee::NUMERIC,
  ALTER COLUMN school_fee SET DEFAULT 0;

ALTER TABLE students
  ALTER COLUMN total_fee TYPE NUMERIC(12, 2) USING total_fee::NUMERIC,
  ALTER COLUMN outstanding_balance TYPE NUMERIC(12, 2) USING outstanding_balance::NUMERIC,
  ALTER COLUMN total_fee SET DEFAULT 0,
  ALTER COLUMN outstanding_balance SET DEFAULT 0;

ALTER TABLE payments
  ALTER COLUMN amount TYPE NUMERIC(12, 2) USING amount::NUMERIC;

-- Class-specific uniform fee.
ALTER TABLE classes
  ADD COLUMN IF NOT EXISTS uniform_fee NUMERIC(12, 2) NOT NULL DEFAULT 0;

-- Expanded student bio + parent profile fields.
ALTER TABLE students ADD COLUMN IF NOT EXISTS surname TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS middle_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE students ADD COLUMN IF NOT EXISTS sex TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS religion TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS town TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS last_school_attended TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS reason_for_leaving TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS requires_uniform BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS father_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS father_occupation TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS father_office_address TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS father_phone TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS mother_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS mother_occupation TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS mother_office_address TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS mother_phone TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS residential_address TEXT;
