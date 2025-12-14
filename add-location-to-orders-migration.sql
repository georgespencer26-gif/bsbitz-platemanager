-- Migration to add location support to orders table
-- Run this in your Supabase SQL Editor

-- Step 1: Add location column to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT 'Geo HQ';

-- Step 2: Add index for location for faster filtering
CREATE INDEX IF NOT EXISTS idx_orders_location ON orders(location);

-- Step 3: Add comments for documentation
COMMENT ON COLUMN orders.location IS 'The site location where the order was placed (Geo HQ or Harry HQ)';
