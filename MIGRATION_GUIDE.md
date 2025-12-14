# Migration Guide: LocalStorage to Supabase

This guide will help you migrate your PlateFlow Inventory application from browser LocalStorage to Supabase database.

## Prerequisites

- A Supabase account (free tier works fine)
- Your Supabase project URL and anon key

## Step 1: Set Up Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the project to be provisioned (takes ~2 minutes)
4. Once ready, go to **Project Settings** → **API**
5. Copy the following values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (the public API key)

## Step 2: Configure Environment Variables

1. Open your `.env` file in the project root
2. Add the following environment variables:

```bash
VITE_SUPABASE_URL=your-project-url-here
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

3. Save the file

## Step 3: Run Database Migration

1. Go to your Supabase project dashboard
2. Click on **SQL Editor** in the left sidebar
3. Click **New Query**
4. Open the `supabase-migration.sql` file in this project
5. Copy all the SQL code and paste it into the Supabase SQL Editor
6. Click **Run** (or press Cmd/Ctrl + Enter)
7. Verify that all tables were created successfully

You should see these tables in your database:
- `inventory_items`
- `letter_stock`
- `orders`
- `expenditures`

## Step 4: Update Your Code to Use Supabase

You have two options for migrating:

### Option A: Gradual Migration (Recommended)

Migrate one component at a time to minimize risk:

1. **Start with Inventory** - Update components that use inventory functions
2. **Then Orders** - Update order-related components
3. **Finally Expenditures** - Update expenditure components

For each component:

**Before (using localStorage):**
```typescript
import { getInventory, updateInventoryItem } from '@/lib/database';
```

**After (using Supabase):**
```typescript
import { getInventory, updateInventoryItem } from '@/lib/database';
```

### Option B: Complete Migration

Replace all imports at once:

**Find and Replace:**
1. Search for: `from '@/lib/database'` or `from "@/lib/database"`
2. Replace with: `from '@/lib/database'` or `from "@/lib/database"`

**Important:** The new database functions are **async**, so you'll need to update your component code to handle promises.

## Step 5: Update React Query Hooks

Since database operations are now async, update your React Query hooks:

**Before (localStorage - synchronous):**
```typescript
const { data: inventory } = useQuery({
  queryKey: ["inventory"],
  queryFn: async () => {
    const data = getInventory(); // synchronous
    return data.sort((a, b) => a.item_name.localeCompare(b.item_name));
  },
});
```

**After (Supabase - asynchronous):**
```typescript
const { data: inventory } = useQuery({
  queryKey: ["inventory"],
  queryFn: async () => {
    const data = await getInventory(); // now async!
    return data.sort((a, b) => a.item_name.localeCompare(b.item_name));
  },
});
```

**For mutations:**
```typescript
const updateMutation = useMutation({
  mutationFn: async ({ id, updates }: { id: string; updates: Partial<InventoryItem> }) => {
    await updateInventoryItem(id, updates); // now async!
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
  },
});
```

## Step 6: Test the Migration

1. **Clear browser cache and localStorage** (important!)
2. Restart your development server:
   ```bash
   npm run dev
   ```
3. Test each feature:
   - ✅ View inventory items
   - ✅ Click on letter cards to see breakdown
   - ✅ Reset inventory
   - ✅ Create new orders
   - ✅ View/edit/delete orders
   - ✅ Create/view/delete expenditures

## Step 7: Initialize Data (First Time Only)

After migration, you'll need to initialize your data:

1. Go to the **Inventory** page
2. Click the **"Reset Inventory"** button
3. This will create the default inventory items and letter stock

## Common Issues & Solutions

### Issue 1: "Missing Supabase environment variables"
**Solution:** Make sure you've added `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your `.env` file and restarted the dev server.

### Issue 2: "Row Level Security policy violation"
**Solution:** The migration script includes policies that allow all operations. If you still see this error, check the Supabase dashboard under **Authentication** → **Policies** to ensure policies are enabled.

### Issue 3: Data not showing up
**Solution:**
1. Check the browser console for errors
2. Go to Supabase dashboard → **Table Editor** to verify data exists
3. Check that your API calls are completing successfully

### Issue 4: "Failed to fetch"
**Solution:**
1. Verify your Supabase project is active (not paused)
2. Check that your environment variables are correct
3. Ensure you have internet connectivity

## Data Migration (Optional)

If you have existing data in localStorage that you want to migrate to Supabase:

### Export LocalStorage Data

Before switching to Supabase, run this in your browser console:

```javascript
// Export all data
const localStorageData = {
  inventory: localStorage.getItem('plateflow_inventory'),
  orders: localStorage.getItem('plateflow_orders'),
  expenditures: localStorage.getItem('plateflow_expenditures'),
  letterBreakdown: localStorage.getItem('plateflow_letter_breakdown')
};

console.log('Copy this data:', JSON.stringify(localStorageData, null, 2));
```

Save the output to a file. Then contact me to help you write a migration script to import this data into Supabase.

## Rollback Plan

If something goes wrong, you can easily rollback:

1. Change imports back to `@/lib/database`
2. Clear Supabase data from browser cache
3. Restart dev server
4. Your original localStorage data should still be there

## Performance Benefits

After migration, you'll get:

- ✅ **Data persistence** - Data survives browser cache clearing
- ✅ **Multi-device sync** - Access from any device
- ✅ **Better performance** - Indexed database queries
- ✅ **Scalability** - No localStorage size limits
- ✅ **Real-time updates** - Automatic sync across tabs (can be added later)
- ✅ **Backup & recovery** - Built-in Supabase backups

## Next Steps

After successful migration:

1. **Add authentication** - Secure your data with Supabase Auth
2. **Enable real-time subscriptions** - Get live updates across devices
3. **Add data validation** - Use Supabase database constraints
4. **Set up automated backups** - Configure in Supabase dashboard
5. **Remove localStorage.ts** - Once fully migrated and tested

## Need Help?

If you encounter issues:
1. Check the browser console for error messages
2. Check the Supabase dashboard logs
3. Review this guide again
4. Create an issue in the project repository

---

**Migration Checklist:**
- [ ] Supabase project created
- [ ] Environment variables configured
- [ ] Database schema migrated
- [ ] Code imports updated
- [ ] React Query hooks updated to async
- [ ] All features tested
- [ ] Data initialized
- [ ] Original localStorage data backed up (if needed)
