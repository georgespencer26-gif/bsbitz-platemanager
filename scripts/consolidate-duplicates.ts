import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey);

async function consolidateDuplicates() {
  console.log('🔍 Fetching expenditures...\n');

  const { data: expenditures } = await supabase
    .from('expenditures')
    .select('*')
    .order('created_at', { ascending: true });

  if (!expenditures) {
    console.log('❌ No expenditures found');
    return;
  }

  // Group by name, description, and amount
  const groups = new Map<string, any[]>();

  expenditures.forEach(exp => {
    const key = `${exp.name}|${exp.description || ''}|${exp.amount}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(exp);
  });

  console.log('📦 Processing duplicate groups...\n');

  let totalDeleted = 0;
  const idsToDelete: string[] = [];

  groups.forEach((exps, key) => {
    if (exps.length > 1) {
      // Keep the first entry (oldest), delete the rest
      const [keepEntry, ...deleteEntries] = exps;

      const [name, description, amount] = key.split('|');
      console.log(`✓ Keeping: ${name} (${amount}) from ${new Date(keepEntry.created_at).toLocaleDateString()}`);
      console.log(`  Removing ${deleteEntries.length} duplicates`);

      deleteEntries.forEach(exp => {
        idsToDelete.push(exp.id);
      });

      totalDeleted += deleteEntries.length;
    }
  });

  if (idsToDelete.length === 0) {
    console.log('\n✅ No duplicates found!');
    return;
  }

  console.log(`\n📊 Summary:`);
  console.log(`   Total duplicates to remove: ${idsToDelete.length}`);
  console.log(`   Groups being consolidated: ${groups.size - (expenditures.length - totalDeleted)}`);

  console.log('\n🗑️  Deleting duplicate entries...');

  // Delete in batches of 50 to avoid potential issues
  const batchSize = 50;
  for (let i = 0; i < idsToDelete.length; i += batchSize) {
    const batch = idsToDelete.slice(i, i + batchSize);

    const { error } = await supabase
      .from('expenditures')
      .delete()
      .in('id', batch);

    if (error) {
      console.error(`❌ Error deleting batch ${i / batchSize + 1}:`, error);
    } else {
      console.log(`   ✓ Deleted batch ${i / batchSize + 1} (${batch.length} entries)`);
    }
  }

  console.log('\n✅ Consolidation complete!');
  console.log(`   Removed: ${totalDeleted} duplicate entries`);
  console.log(`   Remaining: ${expenditures.length - totalDeleted} unique expenditures`);
}

consolidateDuplicates();
