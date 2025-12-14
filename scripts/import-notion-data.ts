import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

// Supabase setup
const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// CSV column mapping to app fields
interface NotionRow {
  'Order Catagory': string;
  'Address': string;
  'Border': string;
  'Custom Spacing': string;
  'Email': string;
  'Expenditure': string;
  'Income': string;
  'Letter Style': string;
  'Name': string;
  'Order Number': string;
  'Paid?': string;
  'Phone': string;
  'Plate Size': string;
  'Point of Sale': string;
  'Registration': string;
  'Sale Date': string;
  'Sticky Pads': string;
  'Text': string;
  'Tint': string;
  'To Do OR Fulfilled?': string;
}

// Valid variants in the app (based on the new sale form)
const VALID_PLATE_SIZES = ['Standard Size', '11"', '14"', '16"', '18"', '20"'];
const VALID_PLATE_STYLES = [
  'Standard Printed',
  '3D Gel',
  '4D 3mm',
  '4D 5mm',
  'SINGLE Standard Printed',
  'SINGLE 3D Gel',
  'SINGLE 4D Gel',
  'SINGLE 4D 3mm',
  'SINGLE 4D 5mm',
];
const VALID_TINTS = ['Clear', 'Smoked', 'Dark Smoked'];
const VALID_STICKY_PADS = ['With Sticky Pads', 'Without Sticky Pads'];
const VALID_BORDERS = ['With Border', 'Without Border'];
const VALID_CUSTOM_SPACING = ['Custom Spaced', 'Standard Spacing'];
const VALID_POINT_OF_SALE = ['Cash', 'Bank Transfer', 'Website'];

// Helper to normalize and validate variants
function normalizeVariant(value: string, validValues: string[], fieldName: string): string | null {
  if (!value || value.trim() === '') return null;

  const trimmed = value.trim();

  // Try exact match first
  const exactMatch = validValues.find(v => v === trimmed);
  if (exactMatch) return exactMatch;

  // Try case-insensitive match
  const caseInsensitiveMatch = validValues.find(v => v.toLowerCase() === trimmed.toLowerCase());
  if (caseInsensitiveMatch) return caseInsensitiveMatch;

  // Try partial match (contains)
  const partialMatch = validValues.find(v => v.toLowerCase().includes(trimmed.toLowerCase()) || trimmed.toLowerCase().includes(v.toLowerCase()));
  if (partialMatch) return partialMatch;

  console.warn(`⚠️  Invalid ${fieldName} variant: "${value}" - ignoring`);
  return null;
}

// Parse date from Notion format (e.g., "April 1, 2024")
function parseNotionDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();

  try {
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) {
      console.warn(`⚠️  Invalid date: "${dateStr}" - using current date`);
      return new Date().toISOString();
    }
    return parsed.toISOString();
  } catch (error) {
    console.warn(`⚠️  Error parsing date: "${dateStr}" - using current date`);
    return new Date().toISOString();
  }
}

// Extract price from strings like "£12.00" or "-£4.68"
function extractPrice(priceStr: string): string {
  if (!priceStr || priceStr.trim() === '') return '0';

  // Remove £ symbol and whitespace
  const cleaned = priceStr.replace(/£/g, '').trim();

  // Parse as float and return as string
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) return '0';

  return parsed.toString();
}

// Generate order number if missing
let orderCounter = 1;
function generateOrderNumber(): string {
  return `IMP${String(orderCounter++).padStart(4, '0')}`;
}

async function importData() {
  const csvPath = '/Users/psgs5/Downloads/Private & Shared 4/Sales CRM 66a27f96b97046a299286d91c0c7c7c0_all.csv';

  console.log('📖 Reading CSV file...');
  let fileContent = fs.readFileSync(csvPath, 'utf-8');

  // Remove BOM if present
  if (fileContent.charCodeAt(0) === 0xFEFF) {
    fileContent = fileContent.slice(1);
  }

  console.log('🔍 Parsing CSV data...');
  const records: NotionRow[] = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  });

  console.log(`✅ Found ${records.length} records in CSV`);

  const orders = [];
  const expenditures = [];

  // Debug: log first few rows and their categories
  console.log('\n🔍 Sample categories from first 5 rows:');
  records.slice(0, 5).forEach((row, idx) => {
    const category = row['Order Catagory']?.trim();
    console.log(`   Row ${idx + 1}: "${category}"`);
  });

  for (const row of records) {
    const category = row['Order Catagory']?.trim();

    // Handle Sales
    if (category === 'Sale') {
      // Extract plate style and clean it
      let plateStyle = row['Letter Style'];
      if (plateStyle) {
        // Remove price info like " (£10)" from the style
        plateStyle = plateStyle.replace(/\s*\([£\d.]+\)/g, '').trim();
      }

      const order = {
        order_number: row['Order Number']?.trim() || generateOrderNumber(),
        customer_name: row['Name']?.trim() || 'Unknown Customer',
        phone: row['Phone']?.trim() || null,
        plate_text: row['Registration']?.trim() || '',
        plate_size: normalizeVariant(row['Plate Size'], VALID_PLATE_SIZES, 'Plate Size') || 'Standard Size',
        plate_style: normalizeVariant(plateStyle, VALID_PLATE_STYLES, 'Plate Style') || 'Standard Printed',
        tint: normalizeVariant(row['Tint'], VALID_TINTS, 'Tint'),
        sticky_pads: normalizeVariant(row['Sticky Pads'], VALID_STICKY_PADS, 'Sticky Pads'),
        border: normalizeVariant(row['Border'], VALID_BORDERS, 'Border'),
        custom_spacing: normalizeVariant(row['Custom Spacing'], VALID_CUSTOM_SPACING, 'Custom Spacing'),
        income: extractPrice(row['Income']),
        expenditure: row['Expenditure'] ? extractPrice(row['Expenditure']) : null,
        email: row['Email']?.trim() || null,
        point_of_sale: normalizeVariant(row['Point of Sale'], VALID_POINT_OF_SALE, 'Point of Sale'),
        paid: row['Paid?']?.trim().toLowerCase() === 'yes',
        address: row['Address']?.trim() || null,
        notes: row['Text']?.trim() || null,
        quantity: 1,
        status: row['To Do OR Fulfilled?']?.trim().toLowerCase() === 'fullfilled' || row['To Do OR Fulfilled?']?.trim().toLowerCase() === 'fulfilled' ? 'fulfilled' : 'pending',
        created_at: parseNotionDate(row['Sale Date']),
      };

      orders.push(order);
    }
    // Handle Expenditures (Plate Supplies, etc.)
    else if (category && category !== 'Sale') {
      const expenditureAmount = extractPrice(row['Expenditure']);

      if (expenditureAmount && parseFloat(expenditureAmount) !== 0) {
        const expenditure = {
          name: category,
          description: row['Name']?.trim() || null,
          amount: expenditureAmount,
          is_recurring: false,
          created_at: parseNotionDate(row['Sale Date']),
        };

        expenditures.push(expenditure);
      }
    }
  }

  console.log(`\n📊 Import Summary:`);
  console.log(`   Orders to import: ${orders.length}`);
  console.log(`   Expenditures to import: ${expenditures.length}`);

  // Import orders
  if (orders.length > 0) {
    console.log('\n📥 Importing orders...');

    // Check for existing order numbers and skip duplicates
    const { data: existingOrders } = await supabase
      .from('orders')
      .select('order_number');

    const existingOrderNumbers = new Set(existingOrders?.map(o => o.order_number) || []);
    console.log(`   Found ${existingOrderNumbers.size} existing order numbers in database`);

    // Also check for duplicates within the import batch itself
    const seenOrderNumbers = new Set();
    const ordersToImport = orders.filter(order => {
      if (existingOrderNumbers.has(order.order_number)) {
        return false; // Skip if in database
      }
      if (seenOrderNumbers.has(order.order_number)) {
        console.log(`   ⚠️  Duplicate order number in import batch: ${order.order_number}`);
        return false; // Skip if duplicate in batch
      }
      seenOrderNumbers.add(order.order_number);
      return true;
    });

    if (ordersToImport.length < orders.length) {
      console.log(`⚠️  Skipping ${orders.length - ordersToImport.length} duplicate order numbers`);
    }

    if (ordersToImport.length > 0) {
      const { data, error } = await supabase
        .from('orders')
        .insert(ordersToImport)
        .select();

      if (error) {
        console.error('❌ Error importing orders:', error);
      } else {
        console.log(`✅ Successfully imported ${data?.length || 0} orders`);
      }
    } else {
      console.log('⚠️  No new orders to import (all duplicates)');
    }
  }

  // Import expenditures
  if (expenditures.length > 0) {
    console.log('\n📥 Importing expenditures...');
    const { data, error } = await supabase
      .from('expenditures')
      .insert(expenditures)
      .select();

    if (error) {
      console.error('❌ Error importing expenditures:', error);
    } else {
      console.log(`✅ Successfully imported ${data?.length || 0} expenditures`);
    }
  }

  console.log('\n🎉 Import completed!');
}

// Run the import
importData().catch(console.error);
