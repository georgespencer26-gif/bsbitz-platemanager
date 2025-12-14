# Database Setup Instructions

## Required Migrations

You need to run TWO SQL migrations in your Supabase database to fix the errors.

### Steps to Apply the Migrations:

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Run Migration 1: Add Location Column**
   - Copy the entire contents of `supabase/migrations/add_location_to_orders.sql`
   - Paste it into the SQL editor
   - Click "Run" or press Cmd/Ctrl + Enter
   - ✅ This fixes the "Could not find the 'location' column" error

4. **Run Migration 2: Create DVLA Documents Table**
   - Click "New Query" again
   - Copy the entire contents of `supabase/migrations/create_dvla_documents_table.sql`
   - Paste it into the SQL editor
   - Click "Run" or press Cmd/Ctrl + Enter
   - ✅ This fixes the "Could not find the table 'dvla_documents'" error

5. **Verify the Changes**
   - Go to "Table Editor" in the left sidebar
   - Check the `orders` table - it should now have a `location` column
   - You should also see a new table called `dvla_documents`

### What This Migration Does:

- ✅ Creates the `dvla_documents` table with all required fields
- ✅ Adds indexes for faster lookups
- ✅ Enables Row Level Security (RLS)
- ✅ Creates policies for data access
- ✅ Adds automatic `updated_at` timestamp trigger
- ✅ Links to the `orders` table with foreign key

### Updated Behavior:

**Documents Pending Logic:**
- Only orders created from **today onwards** will appear as "Documents Pending"
- All historical/past orders are automatically excluded
- This prevents the backlog of old orders from showing up as pending documents

### After Migration:

Once the migration is complete, you'll be able to:
- Add DVLA documents for new orders
- Track entitlement and identity documents
- Ensure DVLA compliance for all new number plate orders
- The "Documents Pending" counter on the dashboard will only show new orders

### Troubleshooting:

If you get any errors when running the migration:
1. Make sure you're connected to the correct Supabase project
2. Check that the `orders` table exists (it should already be there)
3. If the table already exists, you can drop it first with:
   ```sql
   DROP TABLE IF EXISTS public.dvla_documents CASCADE;
   ```
   Then run the full migration again.
