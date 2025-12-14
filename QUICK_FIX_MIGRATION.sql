-- ==================================================
-- COMBINED MIGRATION - Run this in Supabase SQL Editor
-- ==================================================
-- This fixes both errors:
-- 1. "Could not find the 'location' column"
-- 2. "Could not find the table 'dvla_documents'"
-- ==================================================

-- PART 1: Add location column to orders table
-- ==================================================
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS location TEXT DEFAULT 'Geo HQ';

-- Update existing orders to have a default location
UPDATE public.orders SET location = 'Geo HQ' WHERE location IS NULL;


-- PART 2: Create DVLA Documents table
-- ==================================================
CREATE TABLE IF NOT EXISTS public.dvla_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL,
    plate_text TEXT NOT NULL,
    full_name_on_document TEXT NOT NULL,
    entitlement_document_type TEXT NOT NULL,
    entitlement_document_number TEXT NOT NULL,
    identity_document_type TEXT NOT NULL,
    identity_document_number TEXT NOT NULL,
    document_verified BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_dvla_documents_order_id ON public.dvla_documents(order_id);
CREATE INDEX IF NOT EXISTS idx_dvla_documents_verified ON public.dvla_documents(document_verified);

-- Enable Row Level Security
ALTER TABLE public.dvla_documents ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust as needed for your security requirements)
CREATE POLICY "Allow all operations on dvla_documents" ON public.dvla_documents
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_dvla_documents_updated_at
    BEFORE UPDATE ON public.dvla_documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add optional column to orders table to link to DVLA document
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dvla_document_id UUID REFERENCES public.dvla_documents(id) ON DELETE SET NULL;

-- ==================================================
-- MIGRATION COMPLETE
-- ==================================================
