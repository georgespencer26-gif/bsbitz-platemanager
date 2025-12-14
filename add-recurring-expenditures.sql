-- Migration to add recurring expenditure fields
-- Run this in your Supabase SQL Editor

-- Add new columns to expenditures table
ALTER TABLE expenditures
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS recurring_frequency TEXT,
ADD COLUMN IF NOT EXISTS recurring_until_date DATE;

-- Add comments to document the columns
COMMENT ON COLUMN expenditures.recurring_frequency IS 'Frequency of recurring expenditure: "monthly" or "annually"';
COMMENT ON COLUMN expenditures.recurring_until_date IS 'Optional end date for recurring expenditure. If NULL, recurs indefinitely';
