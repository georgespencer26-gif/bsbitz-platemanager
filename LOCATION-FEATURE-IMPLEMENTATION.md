# Location-Based Stock Management Implementation

## Overview
This feature adds location-based stock management to support multiple sites (Geo HQ and Harry HQ). Sales now automatically deplete stock from the correct location, and inventory is tracked separately for each site.

## Database Changes

### 1. Run the SQL Migration
Execute the following SQL script in your Supabase SQL Editor:

**File: `add-location-to-orders-migration.sql`**

This migration:
- Adds a `location` column to the `orders` table (defaults to 'Geo HQ')
- Creates an index on the location column for faster filtering
- Adds documentation comments

**IMPORTANT**: Run this migration before using the new features!

## Features Implemented

### 1. Location-Aware Sales Form
- New "Site Location" dropdown in the sales form
- Choose between "Geo HQ" and "Harry HQ"
- Stock availability checks now filter by selected location
- Shows "In Stock at [Location]" when checking availability

### 2. Automatic Location-Based Stock Depletion
- When a sale is created, stock is automatically depleted from the selected location only
- Example: A sale at Geo HQ will only reduce stock at Geo HQ
- Stock restoration (when orders are deleted/changed) also uses the correct location

### 3. Location Filtering on Sales Page
- New location filter dropdown above the order cards
- Filter options: "All Locations", "Geo HQ", "Harry HQ"
- Shows only orders from the selected location
- Updates order counts in real-time

## Code Changes Summary

### Modified Files:

1. **`src/lib/database.ts`**
   - Updated `Order` interface to include `location: string`
   - Updated `checkStockAvailability()` to accept and use location parameter
   - Updated `depleteStockForOrder()` to deplete stock from order's location only
   - Updated `restoreStockForOrder()` to restore stock to order's location only

2. **`src/components/Sales.tsx`**
   - Added `location` state variable (defaults to "Geo HQ")
   - Added `locationFilter` state for filtering displayed orders
   - Updated stock check useEffect to include location dependency
   - Added location field to sales form
   - Added location selector to create/edit order forms
   - Added location filter dropdown to main sales view
   - Updated order filtering logic to filter by location

### New Files:

1. **`add-location-to-orders-migration.sql`**
   - SQL migration script to add location support to orders table

2. **`LOCATION-FEATURE-IMPLEMENTATION.md`** (this file)
   - Documentation for the location feature

## How to Use

### For End Users:

1. **Creating a Sale:**
   - Fill out the order form as usual
   - Select the site location from the "Site Location" dropdown
   - Stock availability will check the selected location
   - Stock will be depleted from that location when the sale is created

2. **Viewing Sales by Location:**
   - Use the "Filter by Location" dropdown at the top of the Sales page
   - Select "Geo HQ", "Harry HQ", or "All Locations"
   - Order counts and lists will update automatically

3. **Inventory Management:**
   - Go to the Inventory page
   - Use the location tabs (All Stock, Geo HQ, Harry HQ) to view stock at each location
   - Stock Take and New Stock Order features work per-location

## Testing Checklist

- [ ] Run the SQL migration in Supabase
- [ ] Create a test order at Geo HQ
- [ ] Verify stock depletes only at Geo HQ
- [ ] Create a test order at Harry HQ
- [ ] Verify stock depletes only at Harry HQ
- [ ] Filter sales by location and verify correct orders show
- [ ] Delete an order and verify stock is restored to correct location
- [ ] Check stock availability shows correct location stock levels

## Backwards Compatibility

- Existing orders without a location will default to "Geo HQ"
- The `location` column has a DEFAULT value, so existing rows will automatically get "Geo HQ"
- All existing functionality continues to work as before

## Future Enhancements

Potential improvements for later:
- Add more locations beyond Geo HQ and Harry HQ
- Location-based reports and analytics
- Transfer stock between locations
- Per-location pricing or settings
- Multi-location order fulfillment

## Support

If you encounter any issues:
1. Ensure the SQL migration has been run
2. Check that orders have a location value (should default to 'Geo HQ')
3. Verify letter_stock table has location column (from previous migration)
4. Check browser console for any errors
