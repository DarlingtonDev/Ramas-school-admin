-- Remove deprecated class fee columns.
-- Total payable is now computed in the app as:
-- class.school_fee + sum(class_fee_items -> fee_items.amount)

ALTER TABLE classes
  DROP COLUMN IF EXISTS total_fee,
  DROP COLUMN IF EXISTS other_expenses;
