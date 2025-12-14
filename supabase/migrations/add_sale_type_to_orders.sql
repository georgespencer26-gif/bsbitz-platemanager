-- Add sale_type column to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sale_type TEXT DEFAULT 'legal';

-- Update existing orders to be 'legal' type (all existing orders are legal plates)
UPDATE public.orders SET sale_type = 'legal' WHERE sale_type IS NULL;
