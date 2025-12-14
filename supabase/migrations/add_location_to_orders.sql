-- Add location column to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS location TEXT DEFAULT 'Geo HQ';

-- Update existing orders to have a default location
UPDATE public.orders SET location = 'Geo HQ' WHERE location IS NULL;
