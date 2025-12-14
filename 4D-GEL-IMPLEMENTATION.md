# 4D Gel Stock Management Implementation

## Overview
4D Gel plates require special stock management because they use TWO different letter types to create each plate:
- **3D Gel Letters** (the base letters)
- **4D 3mm Letters** (the overlay letters)

For each letter in a registration, a 4D Gel plate requires BOTH types of letters in equal quantities.

## How It Works

### Stock Checking
When you check stock availability for a "4D Gel" plate style:

1. The system identifies the plate style as "4D Gel"
2. It looks up BOTH inventory items:
   - 3D Gel Letters
   - 4D 3mm Letters
3. For each letter in the registration (multiplied by 2 for a pair of plates):
   - Checks if enough 3D Gel letters are available
   - Checks if enough 4D 3mm letters are available
4. Reports any missing or insufficient stock separately for each type:
   - Example: "A (3D Gel): Need 4, Have 2"
   - Example: "B (4D 3mm): Need 4, Have 0"

### Stock Depletion
When a 4D Gel order is created or updated:

1. The system calculates letter quantities needed (x2 for pair of plates)
2. Depletes the required quantity from **3D Gel Letters** inventory
3. Depletes the same quantity from **4D 3mm Letters** inventory
4. Both depletions are done for the specific location (Geo HQ or Harry HQ)

### Stock Restoration
When a 4D Gel order is deleted or modified:

1. The system calculates the original letter quantities
2. Restores those quantities to **3D Gel Letters** inventory
3. Restores the same quantities to **4D 3mm Letters** inventory
4. Both restorations are done for the specific location

## Example

### Creating a 4D Gel Order
**Registration:** "AB12 CDE"
**Location:** Geo HQ

**Letters Used (x2 for pair):**
- A: 2
- B: 2
- C: 2
- D: 2
- E: 2
- 1: 2
- 2: 2

**Stock Depleted:**
- From "3D Gel Letters" at Geo HQ:
  - A: -2, B: -2, C: -2, D: -2, E: -2, 1: -2, 2: -2
- From "4D 3mm Letters" at Geo HQ:
  - A: -2, B: -2, C: -2, D: -2, E: -2, 1: -2, 2: -2

## Code Implementation

### Files Modified
- **`src/lib/database.ts`**
  - `checkStockAvailability()` - Special handling for "4D Gel" style
  - `depleteStockForOrder()` - Depletes from both inventory types
  - `restoreStockForOrder()` - Restores to both inventory types

### Key Logic
```typescript
// Detection
if (plateStyle === '4D Gel') {
  // Find both inventory items
  const gelItem = inventoryItems?.find(item => item.item_name === '3D Gel Letters');
  const fourDItem = inventoryItems?.find(item => item.item_name === '4D 3mm Letters');

  // Check/deplete/restore BOTH inventories
  // ... process both types separately
}
```

## User Experience

### Sales Form
1. Select "4D Gel" as the Letter Style
2. The stock checker will automatically:
   - Verify both 3D Gel and 4D 3mm stock availability
   - Show which specific letter type is missing if unavailable
   - Display "In Stock at [Location]" only if BOTH types are available

### Stock Availability Messages
- **All stock available:** "In Stock at Geo HQ"
- **Missing stock (3D Gel):** "Not enough stock: A (3D Gel) - Need 4, Have 2"
- **Missing stock (4D 3mm):** "Not enough stock: B (4D 3mm) - Need 4, Have 0"
- **Missing both types:** Shows all missing/insufficient items from both inventories

### Inventory Page
- View and manage 3D Gel Letters separately from 4D 3mm Letters
- Each inventory item has its own stock levels per location
- Stock Take feature works independently for each type

## Testing Checklist

- [ ] Create a 4D Gel order with registration "AB12"
- [ ] Verify that stock is depleted from BOTH 3D Gel and 4D 3mm inventories
- [ ] Check that the correct quantities are depleted (x2 for pair)
- [ ] Delete the order and verify stock is restored to BOTH inventories
- [ ] Try to create an order when 3D Gel stock is low - verify error message specifies "(3D Gel)"
- [ ] Try to create an order when 4D 3mm stock is low - verify error message specifies "(4D 3mm)"
- [ ] Verify location-based stock works correctly (Geo HQ vs Harry HQ)
- [ ] Check other plate styles (3D Gel, 4D 3mm, 4D 5mm) still work normally

## Important Notes

1. **Inventory Names Must Match:**
   - The code looks for exact names: "3D Gel Letters" and "4D 3mm Letters"
   - Ensure these inventory items exist in your database

2. **Location-Aware:**
   - All stock checks, depletions, and restorations respect the location field
   - A sale at Geo HQ will only affect stock at Geo HQ

3. **Backwards Compatible:**
   - Other plate styles (3D Gel, 4D 3mm, 4D 5mm) continue to work normally
   - Only "4D Gel" triggers the special dual-inventory logic

4. **Error Handling:**
   - If either inventory item is missing, operations fail gracefully
   - Console warnings are logged for debugging

## Future Enhancements

Potential improvements:
- Add a visual indicator in the sales form showing 4D Gel uses both types
- Create a composite inventory view showing 4D Gel "capacity" based on both stocks
- Add warnings when one type is running lower than the other
- Batch stock adjustment tool for 4D Gel to add equal quantities to both types
