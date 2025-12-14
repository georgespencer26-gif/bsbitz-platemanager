# Location Filter Setup Guide

This guide explains how to set up the location-based inventory filtering feature for your PlateManager application.

## Overview

The inventory system now supports filtering letters by location:
- **Geo HQ** - First location
- **Harry HQ** - Second location
- **All Stock** - Combined view of all locations (default)

## Database Migration Required

To enable this feature, you need to run a database migration to add the `location` column to the `letter_stock` table.

### For Existing Databases

If you already have a database with data, run the migration script:

1. Open your Supabase project dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of `add-location-migration.sql`
4. Run the migration

This will:
- Add the `location` column to the `letter_stock` table
- Set default location to "Geo HQ" for existing records
- Duplicate all existing letter stock for "Harry HQ" location
- Update constraints and indexes

### For New Databases

If you're setting up a fresh database, simply run the main migration file:

1. Open your Supabase project dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of `supabase-migration.sql`
4. Run the migration

The schema already includes the location field with proper constraints.

## Features Implemented

### 1. Location Filter UI
- Added a tab interface on the `/inventory` page
- Three filter options: "All Stock", "Geo HQ", "Harry HQ"
- Default view is "All Stock"

### 2. Aggregated Stock View
When viewing "All Stock", the system automatically aggregates quantities from both locations:
- Example: If "A" has 5 pieces at Geo HQ and 3 pieces at Harry HQ, "All Stock" shows 8 pieces total

### 3. Location-Specific Views
When filtering by a specific location, you see only the stock at that location.

### 4. Updated Data Structure
- **TypeScript Types**: `LetterStock` interface now includes `location` field
- **Database Schema**: `letter_stock` table has `location` column
- **Unique Constraint**: Changed from `(inventory_item_id, letter)` to `(inventory_item_id, letter, location)`

## Testing

After running the migration:

1. Visit `http://192.168.0.144:8081/` (or your local development URL)
2. Navigate to the Inventory page
3. You should see three tabs: "All Stock", "Geo HQ", "Harry HQ"
4. Click on an inventory item to view letter breakdown
5. Switch between location filters to see different stock levels

## Files Modified

- `supabase-migration.sql` - Updated schema with location support
- `add-location-migration.sql` - Migration script for existing databases
- `src/lib/database.ts` - Updated types and queries to support location filtering
- `src/components/InventoryList.tsx` - Added location filter UI
- `vite.config.ts` - Updated to allow network access (host: "0.0.0.0")

## Notes

- The location filter applies to both the inventory view and stock take mode
- Stock initialization now creates letters for both Geo HQ and Harry HQ automatically
- Random quantities (200-250 pieces per letter) are generated for each location independently
- Stock take mode defaults to "Geo HQ" location but can be switched to "Harry HQ" or "All Stock"
- When doing a stock take, you can filter by location to update only that location's inventory
