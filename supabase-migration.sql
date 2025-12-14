-- Supabase Migration Script for PlateFlow Inventory
-- Run this in your Supabase SQL Editor

-- ============================================
-- 1. INVENTORY ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name TEXT NOT NULL,
  item_type TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  reorder_level INTEGER DEFAULT 100,
  unit TEXT NOT NULL DEFAULT 'pieces',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_inventory_items_item_type ON inventory_items(item_type);

-- ============================================
-- 2. LETTER STOCK TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS letter_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  letter TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  location TEXT NOT NULL DEFAULT 'Geo HQ',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(inventory_item_id, letter, location)
);

-- Add indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_letter_stock_inventory_item ON letter_stock(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_letter_stock_letter ON letter_stock(letter);
CREATE INDEX IF NOT EXISTS idx_letter_stock_location ON letter_stock(location);

-- ============================================
-- 3. ORDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT,
  plate_text TEXT NOT NULL,
  plate_size TEXT NOT NULL,
  plate_style TEXT NOT NULL,
  tint TEXT,
  sticky_pads TEXT,
  border TEXT,
  custom_spacing TEXT,
  income TEXT,
  expenditure TEXT,
  email TEXT,
  point_of_sale TEXT,
  paid BOOLEAN DEFAULT FALSE,
  address TEXT,
  notes TEXT,
  quantity INTEGER DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);

-- ============================================
-- 4. EXPENDITURES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS expenditures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  is_recurring BOOLEAN DEFAULT FALSE,
  recurring_frequency TEXT, -- 'monthly' or 'annually'
  recurring_until_date DATE, -- Optional end date for recurring expenditure
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_expenditures_created_at ON expenditures(created_at DESC);

-- ============================================
-- 5. TRIGGERS FOR UPDATED_AT
-- ============================================
-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for all tables
CREATE TRIGGER update_inventory_items_updated_at BEFORE UPDATE ON inventory_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_letter_stock_updated_at BEFORE UPDATE ON letter_stock
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_expenditures_updated_at BEFORE UPDATE ON expenditures
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS) - OPTIONAL
-- ============================================
-- Enable RLS on all tables (uncomment if you want authentication)
-- ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE letter_stock ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE expenditures ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations for authenticated users
-- CREATE POLICY "Allow all for authenticated users" ON inventory_items FOR ALL USING (auth.role() = 'authenticated');
-- CREATE POLICY "Allow all for authenticated users" ON letter_stock FOR ALL USING (auth.role() = 'authenticated');
-- CREATE POLICY "Allow all for authenticated users" ON orders FOR ALL USING (auth.role() = 'authenticated');
-- CREATE POLICY "Allow all for authenticated users" ON expenditures FOR ALL USING (auth.role() = 'authenticated');

-- For now, allow public access (REMOVE IN PRODUCTION)
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE letter_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenditures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations" ON inventory_items FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON letter_stock FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON orders FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON expenditures FOR ALL USING (true);

-- ============================================
-- 7. SEED DATA
-- ============================================
-- Insert initial inventory items
INSERT INTO inventory_items (item_name, item_type, quantity, reorder_level, unit)
VALUES
  ('3D Gel Letters', 'Letters', 0, 100, 'pieces'),
  ('4D 3mm Letters', 'Letters', 0, 100, 'pieces'),
  ('4D 5mm Letters', 'Letters', 0, 100, 'pieces')
ON CONFLICT DO NOTHING;

-- Note: Letter stock will be initialized by the application
