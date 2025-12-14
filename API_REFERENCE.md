# API Reference: LocalStorage vs Supabase

This document shows the differences between the old localStorage API and the new Supabase API.

## Key Differences

1. **All functions are now async** - You must use `await` or `.then()`
2. **Error handling** - Functions now throw errors instead of silently failing
3. **Return types** - Same TypeScript interfaces, just wrapped in Promises

---

## Inventory Functions

### `getInventory()`

**Before (LocalStorage):**
```typescript
const inventory = getInventory(); // synchronous
// Returns: InventoryItem[]
```

**After (Supabase):**
```typescript
const inventory = await getInventory(); // asynchronous
// Returns: Promise<InventoryItem[]>
```

---

### `updateInventoryItem(id, updates)`

**Before (LocalStorage):**
```typescript
updateInventoryItem('123', { quantity: 50 }); // void, no return
```

**After (Supabase):**
```typescript
await updateInventoryItem('123', { quantity: 50 }); // Promise<void>
// Throws error if update fails
```

---

### `addInventoryItem(item)`

**Before (LocalStorage):**
```typescript
const newItem = addInventoryItem({
  item_name: 'New Item',
  item_type: 'Letters',
  quantity: 0,
  reorder_level: 100,
  unit: 'pieces'
});
// Returns: InventoryItem (with generated id)
```

**After (Supabase):**
```typescript
const newItem = await addInventoryItem({
  item_name: 'New Item',
  item_type: 'Letters',
  quantity: 0,
  reorder_level: 100,
  unit: 'pieces'
});
// Returns: Promise<InventoryItem> (with UUID from database)
```

---

### `resetInventory()`

**Before (LocalStorage):**
```typescript
resetInventory(); // void
```

**After (Supabase):**
```typescript
await resetInventory(); // Promise<void>
// Deletes all data and re-initializes with defaults
```

---

## Letter Breakdown Functions

### `getLetterBreakdown(itemId)`

**Before (LocalStorage):**
```typescript
const breakdown = getLetterBreakdown('1');
// Returns: LetterBreakdown | undefined
```

**After (Supabase):**
```typescript
const breakdown = await getLetterBreakdown('uuid-here');
// Returns: Promise<LetterBreakdown | undefined>
```

---

### `updateLetterQuantity(itemId, letter, quantity)`

**Before (LocalStorage):**
```typescript
updateLetterQuantity('1', 'A', 5);
```

**After (Supabase):**
```typescript
await updateLetterQuantity('uuid-here', 'A', 5);
// Throws error if update fails
```

---

## Order Functions

### `getOrders()`

**Before (LocalStorage):**
```typescript
const orders = getOrders();
// Returns: Order[]
```

**After (Supabase):**
```typescript
const orders = await getOrders();
// Returns: Promise<Order[]>
```

---

### `addOrder(order)`

**Before (LocalStorage):**
```typescript
const newOrder = addOrder({
  order_number: 'ORD-001',
  customer_name: 'John Doe',
  plate_text: 'ABC123',
  // ... other fields
});
```

**After (Supabase):**
```typescript
const newOrder = await addOrder({
  order_number: 'ORD-001',
  customer_name: 'John Doe',
  plate_text: 'ABC123',
  // ... other fields
});
```

---

### `updateOrder(id, updates)`

**Before (LocalStorage):**
```typescript
updateOrder('123', { status: 'completed' });
```

**After (Supabase):**
```typescript
await updateOrder('uuid-here', { status: 'completed' });
```

---

### `deleteOrder(id)`

**Before (LocalStorage):**
```typescript
deleteOrder('123');
```

**After (Supabase):**
```typescript
await deleteOrder('uuid-here');
```

---

## Expenditure Functions

### `getExpenditures()`

**Before (LocalStorage):**
```typescript
const expenditures = getExpenditures();
```

**After (Supabase):**
```typescript
const expenditures = await getExpenditures();
```

---

### `addExpenditure(expenditure)`

**Before (LocalStorage):**
```typescript
const newExp = addExpenditure({
  name: 'Office Supplies',
  amount: '50.00',
  description: 'Paper and pens'
});
```

**After (Supabase):**
```typescript
const newExp = await addExpenditure({
  name: 'Office Supplies',
  amount: '50.00',
  description: 'Paper and pens'
});
```

---

### `updateExpenditure(id, updates)`

**Before (LocalStorage):**
```typescript
updateExpenditure('123', { amount: '75.00' });
```

**After (Supabase):**
```typescript
await updateExpenditure('uuid-here', { amount: '75.00' });
```

---

### `deleteExpenditure(id)`

**Before (LocalStorage):**
```typescript
deleteExpenditure('123');
```

**After (Supabase):**
```typescript
await deleteExpenditure('uuid-here');
```

---

## React Query Examples

### Query Example

```typescript
import { useQuery } from '@tanstack/react-query';
import { getInventory } from '@/lib/database';

const { data: inventory, isLoading, error } = useQuery({
  queryKey: ['inventory'],
  queryFn: getInventory, // No need to wrap, it's already async!
});
```

### Mutation Example

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateInventoryItem } from '@/lib/database';

const queryClient = useQueryClient();

const updateMutation = useMutation({
  mutationFn: async ({ id, updates }: { id: string; updates: Partial<InventoryItem> }) => {
    await updateInventoryItem(id, updates);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['inventory'] });
  },
  onError: (error) => {
    console.error('Failed to update:', error);
    alert('Failed to update inventory item');
  },
});

// Usage
updateMutation.mutate({
  id: 'some-uuid',
  updates: { quantity: 100 }
});
```

### Delete Mutation Example

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteOrder } from '@/lib/database';

const queryClient = useQueryClient();

const deleteMutation = useMutation({
  mutationFn: deleteOrder,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
  },
});

// Usage
deleteMutation.mutate('order-uuid-here');
```

---

## Error Handling

All functions now throw errors instead of silently failing. Wrap in try-catch or handle with React Query's `onError`:

```typescript
try {
  await updateInventoryItem(id, updates);
  console.log('Success!');
} catch (error) {
  console.error('Failed:', error);
  alert('Something went wrong');
}
```

Or with React Query:

```typescript
const mutation = useMutation({
  mutationFn: updateInventoryItem,
  onError: (error) => {
    console.error('Mutation failed:', error);
    alert('Failed to update. Please try again.');
  },
  onSuccess: () => {
    console.log('Success!');
  },
});
```

---

## Type Safety

TypeScript types remain exactly the same:

```typescript
// These interfaces are identical in both versions
interface InventoryItem { ... }
interface Order { ... }
interface Expenditure { ... }
interface LetterBreakdown { ... }
interface LetterStock { ... }
```

The only difference is that functions now return `Promise<T>` instead of `T`.

---

## Migration Checklist for Each Component

When migrating a component:

- [ ] Change import from `@/lib/database` to `@/lib/database`
- [ ] Add `await` to all function calls
- [ ] Ensure functions are called inside `async` functions or React Query hooks
- [ ] Add error handling (try-catch or onError)
- [ ] Test the component thoroughly
- [ ] Check browser console for errors

---

## Quick Reference Table

| Function | Old (Sync) | New (Async) | Return Type |
|----------|-----------|-------------|-------------|
| `getInventory` | ✓ | `await` | `Promise<InventoryItem[]>` |
| `updateInventoryItem` | ✓ | `await` | `Promise<void>` |
| `addInventoryItem` | ✓ | `await` | `Promise<InventoryItem>` |
| `resetInventory` | ✓ | `await` | `Promise<void>` |
| `getLetterBreakdown` | ✓ | `await` | `Promise<LetterBreakdown \| undefined>` |
| `updateLetterQuantity` | ✓ | `await` | `Promise<void>` |
| `getOrders` | ✓ | `await` | `Promise<Order[]>` |
| `addOrder` | ✓ | `await` | `Promise<Order>` |
| `updateOrder` | ✓ | `await` | `Promise<void>` |
| `deleteOrder` | ✓ | `await` | `Promise<void>` |
| `getExpenditures` | ✓ | `await` | `Promise<Expenditure[]>` |
| `addExpenditure` | ✓ | `await` | `Promise<Expenditure>` |
| `updateExpenditure` | ✓ | `await` | `Promise<void>` |
| `deleteExpenditure` | ✓ | `await` | `Promise<void>` |
