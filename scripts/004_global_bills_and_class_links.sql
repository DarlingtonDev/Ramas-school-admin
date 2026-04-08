-- Global bills model:
-- - fee_items: standalone bills for a term (not tied to class directly)
-- - class_fee_items: selected bill checkboxes per class

CREATE TABLE IF NOT EXISTS fee_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_new_intake_only BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fee_items_term_id ON fee_items(term_id);

CREATE TABLE IF NOT EXISTS class_fee_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id UUID NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  fee_item_id UUID NOT NULL REFERENCES fee_items(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_class_fee_items_term_class
  ON class_fee_items(term_id, class_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'class_fee_items_unique_link'
  ) THEN
    ALTER TABLE class_fee_items
      ADD CONSTRAINT class_fee_items_unique_link UNIQUE (term_id, class_id, fee_item_id);
  END IF;
END $$;

ALTER TABLE fee_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_fee_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'fee_items'
      AND policyname = 'Allow all operations on fee_items'
  ) THEN
    CREATE POLICY "Allow all operations on fee_items"
      ON fee_items FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'class_fee_items'
      AND policyname = 'Allow all operations on class_fee_items'
  ) THEN
    CREATE POLICY "Allow all operations on class_fee_items"
      ON class_fee_items FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

