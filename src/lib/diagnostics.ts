import { supabase } from './supabase';

/**
 * Run diagnostics to check Supabase connection and tables
 */
export async function runDiagnostics() {
  console.log('🔍 Running Supabase diagnostics...');

  const results = {
    connection: false,
    tables: {
      inventory_items: false,
      letter_stock: false,
      orders: false,
      expenditures: false,
    },
    data: {
      inventory_count: 0,
      orders_count: 0,
      expenditures_count: 0,
    },
    errors: [] as string[],
  };

  // Test 1: Check if we can connect
  try {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('count');

    if (error) {
      results.errors.push(`Connection error: ${error.message}`);
      console.error('❌ Connection failed:', error);
    } else {
      results.connection = true;
      results.tables.inventory_items = true;
      console.log('✅ Connection successful');
    }
  } catch (err: any) {
    results.errors.push(`Connection exception: ${err.message}`);
    console.error('❌ Connection exception:', err);
  }

  // Test 2: Check each table
  const tables = ['inventory_items', 'letter_stock', 'orders', 'expenditures'];

  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        results.errors.push(`Table ${table}: ${error.message}`);
        console.error(`❌ Table ${table} error:`, error);
      } else {
        results.tables[table as keyof typeof results.tables] = true;
        console.log(`✅ Table ${table} exists`);
      }
    } catch (err: any) {
      results.errors.push(`Table ${table} exception: ${err.message}`);
      console.error(`❌ Table ${table} exception:`, err);
    }
  }

  // Test 3: Count data
  if (results.tables.inventory_items) {
    try {
      const { count } = await supabase
        .from('inventory_items')
        .select('*', { count: 'exact', head: true });
      results.data.inventory_count = count || 0;
      console.log(`📊 Inventory items: ${count}`);
    } catch (err) {
      console.error('Failed to count inventory:', err);
    }
  }

  if (results.tables.orders) {
    try {
      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true });
      results.data.orders_count = count || 0;
      console.log(`📊 Orders: ${count}`);
    } catch (err) {
      console.error('Failed to count orders:', err);
    }
  }

  if (results.tables.expenditures) {
    try {
      const { count } = await supabase
        .from('expenditures')
        .select('*', { count: 'exact', head: true });
      results.data.expenditures_count = count || 0;
      console.log(`📊 Expenditures: ${count}`);
    } catch (err) {
      console.error('Failed to count expenditures:', err);
    }
  }

  // Summary
  console.log('\n📋 Diagnostic Summary:');
  console.log('Connection:', results.connection ? '✅' : '❌');
  console.log('Tables:', results.tables);
  console.log('Data counts:', results.data);

  if (results.errors.length > 0) {
    console.log('\n❌ Errors found:');
    results.errors.forEach(err => console.log(`  - ${err}`));
  }

  return results;
}

// Auto-run diagnostics in development
if (import.meta.env.DEV) {
  runDiagnostics();
}
