-- Migration to add location support to existing letter_stock table
-- Run this in your Supabase SQL Editor if you already have the database set up

-- Step 1: Add location column to letter_stock table
ALTER TABLE letter_stock ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT 'Geo HQ';

-- Step 2: Drop the old unique constraint
ALTER TABLE letter_stock DROP CONSTRAINT IF EXISTS letter_stock_inventory_item_id_letter_key;

-- Step 3: Add new unique constraint including location
ALTER TABLE letter_stock ADD CONSTRAINT letter_stock_inventory_item_id_letter_location_key
  UNIQUE(inventory_item_id, letter, location);

-- Step 4: Add index for location for faster filtering
CREATE INDEX IF NOT EXISTS idx_letter_stock_location ON letter_stock(location);

-- Step 5: Duplicate existing letter stock for Harry HQ location
-- This creates a copy of all existing letter stock but for the Harry HQ location
INSERT INTO letter_stock (inventory_item_id, letter, quantity, location)
SELECT
  inventory_item_id,
  letter,
  FLOOR(RANDOM() * 51 + 200)::INTEGER as quantity, -- Random quantity 200-250 for Harry HQ
  'Harry HQ' as location
FROM letter_stock
WHERE location = 'Geo HQ'
ON CONFLICT (inventory_item_id, letter, location) DO NOTHING;
