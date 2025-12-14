# Stock Take Location Filter Update

## Summary of Changes

This update adds location-based filtering to the Stock Take feature and adjusts the default stock quantities across the system.

## Changes Made

### 1. Stock Take Location Filtering

The Stock Take feature now includes location filtering, allowing you to perform stock takes for specific locations:

- **Default Location**: Geo HQ
- **Available Options**: Geo HQ, Harry HQ, All Stock
- **Location Tabs**: Added to the Stock Take interface for easy switching

#### How It Works

1. When you enter Stock Take mode, you'll see location filter tabs at the top
2. Select the location you want to stock take (defaults to Geo HQ)
3. The stock quantities shown will be specific to that location
4. Updates are saved only for the selected location
5. You can switch locations during a stock take to update multiple locations

#### Key Features

- **Location-Specific Updates**: Changes only affect the selected location
- **Visual Indicator**: The current location is displayed in the stock total section
- **Persistent Selection**: Location selection persists as you move through items
- **Independent Stock Tracking**: Each location maintains separate inventory counts

### 2. Stock Quantity Adjustments

Updated default stock quantities from 7-10 pieces to **200-250 pieces per letter** at each location.

#### Changes Applied

- **Database Initialization**: New letter stock entries are created with 200-250 pieces
- **Migration Script**: Updated to generate 200-250 pieces for Harry HQ
- **Both Locations**: Geo HQ and Harry HQ each get 200-250 pieces independently

#### Total Stock Example

For a single letter (e.g., "A"):
- Geo HQ: 200-250 pieces
- Harry HQ: 200-250 pieces
- All Stock: 400-500 pieces (combined total)

### 3. Updated Database Functions

#### `updateLetterQuantity()`
Now accepts an optional `location` parameter:
```typescript
updateLetterQuantity(itemId, letter, quantity, location?)
```

- When location is specified and not "All Stock", updates only that location
- Maintains backward compatibility with existing code

## Files Modified

1. **[src/components/StockTake.tsx](src/components/StockTake.tsx)**
   - Added location filter state
   - Added Tabs UI component for location selection
   - Updated queries to pass location filter
   - Updated mutation to save changes to specific location

2. **[src/lib/database.ts](src/lib/database.ts)**
   - Updated `updateLetterQuantity()` to accept location parameter
   - Changed `generateRandomQuantity()` from 7-10 to 200-250
   - Added location filtering to update queries

3. **[add-location-migration.sql](add-location-migration.sql)**
   - Updated Harry HQ stock generation to 200-250 pieces

4. **[LOCATION_FILTER_SETUP.md](LOCATION_FILTER_SETUP.md)**
   - Updated documentation to reflect new stock quantities
   - Added notes about Stock Take location filtering

## Testing the Feature

1. Navigate to the Inventory page
2. Click "Stock Take" button
3. You'll see three location tabs: **Geo HQ**, **Harry HQ**, **All Stock**
4. Select a location (e.g., Geo HQ)
5. Update quantities for letters as needed
6. Click "Save & Next" to save changes for that location
7. Switch to another location to update different inventory

## Important Notes

- **Separate Inventories**: Each location has completely independent inventory counts
- **All Stock Mode**: When "All Stock" is selected, quantities represent the sum of all locations
- **Stock Take Default**: Stock takes default to "Geo HQ" as this is the most common use case
- **Migration Required**: Run `add-location-migration.sql` to add location support to existing databases
- **Fresh Installations**: New databases automatically get 200-250 pieces per letter at each location

## Benefits

1. **Realistic Inventory Levels**: 200-250 pieces per letter is more representative of actual stock
2. **Location-Specific Stock Takes**: Perform stock takes at individual locations without affecting others
3. **Better Organization**: Keep track of inventory at Geo HQ and Harry HQ separately
4. **Flexibility**: Can still view combined stock with "All Stock" option
5. **Efficient Workflow**: Rare to stock take all locations together - this matches real-world usage
