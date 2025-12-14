import { supabase } from './supabase';

// ============================================
// TYPE DEFINITIONS (Keep same as localStorage)
// ============================================
export interface LetterStock {
  letter: string;
  quantity: number;
  location: string;
}

export interface LetterBreakdown {
  item_id: string;
  item_name: string;
  letters: LetterStock[];
  updated_at: string;
}

export interface InventoryItem {
  id: string;
  item_name: string;
  item_type: string;
  quantity: number;
  reorder_level: number;
  unit: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  phone?: string;
  plate_text: string;
  plate_size: string;
  plate_style: string;
  tint?: string;
  sticky_pads?: string;
  border?: string;
  custom_spacing?: string;
  income?: string;
  expenditure?: string;
  email?: string;
  point_of_sale?: string;
  paid?: boolean;
  address?: string;
  notes?: string;
  quantity: number;
  status: string;
  location: string; // Site location (Geo HQ or Harry HQ)
  sale_type?: string; // 'legal' or 'show'
  dvla_document_id?: string; // Link to DVLA document
  created_at: string;
  updated_at: string;
}

export interface DVLADocument {
  id: string;
  order_id: string;
  order_number: string;
  plate_text: string;
  full_name_on_document: string;
  entitlement_document_type: string; // V5C, V5C/2, V5C/3, V778, V750, V11
  entitlement_document_number: string;
  identity_document_type: string; // Driving Licence, Passport, etc.
  identity_document_number: string;
  document_verified: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Expenditure {
  id: string;
  name: string;
  description?: string;
  amount: string;
  is_recurring?: boolean;
  recurring_frequency?: 'monthly' | 'annually';
  recurring_until_date?: string;
  created_at: string;
  updated_at: string;
  is_virtual?: boolean; // Added to track virtual recurring entries
  original_id?: string; // The actual database ID for virtual entries
}

// ============================================
// HELPER FUNCTIONS
// ============================================
const generateRandomQuantity = () => {
  // Generate random quantity between 200-250 per letter
  return Math.floor(Math.random() * 51) + 200; // 200-250 pieces
};

// ============================================
// INVENTORY FUNCTIONS
// ============================================
export const getInventory = async (): Promise<InventoryItem[]> => {
  try {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .order('item_name', { ascending: true });

    if (error) {
      console.error('Error fetching inventory:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Failed to get inventory:', error);
    return [];
  }
};

export const updateInventoryItem = async (
  id: string,
  updates: Partial<InventoryItem>
): Promise<void> => {
  try {
    const { error } = await supabase
      .from('inventory_items')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('Error updating inventory item:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to update inventory item:', error);
    throw error;
  }
};

export const addInventoryItem = async (
  item: Omit<InventoryItem, 'id' | 'created_at' | 'updated_at'>
): Promise<InventoryItem> => {
  try {
    const { data, error } = await supabase
      .from('inventory_items')
      .insert([item])
      .select()
      .single();

    if (error) {
      console.error('Error adding inventory item:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to add inventory item:', error);
    throw error;
  }
};

export const resetInventory = async (): Promise<void> => {
  try {
    // Delete all letter stock
    await supabase.from('letter_stock').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    // Delete all inventory items
    await supabase.from('inventory_items').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    // Re-insert default inventory items
    const defaultItems = [
      {
        item_name: '3D Gel Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
      },
      {
        item_name: '4D 3mm Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
      },
      {
        item_name: '4D 5mm Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
      },
    ];

    const { data: insertedItems, error: insertError } = await supabase
      .from('inventory_items')
      .insert(defaultItems)
      .select();

    if (insertError) {
      console.error('Error resetting inventory:', insertError);
      throw insertError;
    }

    // Initialize letter breakdown for each item
    if (insertedItems) {
      await initializeLetterBreakdown(insertedItems);
    }
  } catch (error) {
    console.error('Failed to reset inventory:', error);
    throw error;
  }
};

// ============================================
// LETTER BREAKDOWN FUNCTIONS
// ============================================
const initializeLetterBreakdown = async (items: InventoryItem[]): Promise<void> => {
  try {
    // Letters A-Z excluding O and Q, plus numbers 0-9
    const letters = 'ABCDEFGHIJKLMNPRSTUVWXYZ'.split('');
    const numbers = '0123456789'.split('');
    const allCharacters = [...letters, ...numbers];
    const locations = ['Geo HQ', 'Harry HQ'];

    const letterStockEntries = items.flatMap((item) =>
      locations.flatMap((location) =>
        allCharacters.map((char) => ({
          inventory_item_id: item.id,
          letter: char,
          quantity: generateRandomQuantity(),
          location: location,
        }))
      )
    );

    const { error } = await supabase
      .from('letter_stock')
      .insert(letterStockEntries);

    if (error) {
      console.error('Error initializing letter breakdown:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to initialize letter breakdown:', error);
    throw error;
  }
};

export const getLetterBreakdown = async (
  itemId: string,
  location?: string
): Promise<LetterBreakdown | undefined> => {
  try {
    // Get the inventory item
    const { data: item, error: itemError } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('id', itemId)
      .single();

    if (itemError) {
      console.error('Error fetching inventory item:', itemError);
      return undefined;
    }

    // Build query for letter stock
    let query = supabase
      .from('letter_stock')
      .select('letter, quantity, location')
      .eq('inventory_item_id', itemId);

    // Add location filter if specified
    if (location && location !== 'All Stock') {
      query = query.eq('location', location);
    }

    const { data: letterStockData, error: letterError } = await query
      .order('letter', { ascending: true });

    if (letterError) {
      console.error('Error fetching letter stock:', letterError);
      return undefined;
    }

    // If no letter stock exists, initialize it
    if (!letterStockData || letterStockData.length === 0) {
      await initializeLetterBreakdown([item]);

      // Fetch again after initialization
      let refetchQuery = supabase
        .from('letter_stock')
        .select('letter, quantity, location')
        .eq('inventory_item_id', itemId);

      if (location && location !== 'All Stock') {
        refetchQuery = refetchQuery.eq('location', location);
      }

      const { data: newLetterStockData } = await refetchQuery
        .order('letter', { ascending: true });

      return {
        item_id: item.id,
        item_name: item.item_name,
        letters: newLetterStockData || [],
        updated_at: item.updated_at,
      };
    }

    // If filtering for "All Stock", aggregate quantities by letter
    if (!location || location === 'All Stock') {
      const aggregatedLetters: Record<string, number> = {};
      letterStockData.forEach(ls => {
        aggregatedLetters[ls.letter] = (aggregatedLetters[ls.letter] || 0) + ls.quantity;
      });

      const aggregated = Object.entries(aggregatedLetters).map(([letter, quantity]) => ({
        letter,
        quantity,
        location: 'All Stock'
      })).sort((a, b) => a.letter.localeCompare(b.letter));

      return {
        item_id: item.id,
        item_name: item.item_name,
        letters: aggregated,
        updated_at: item.updated_at,
      };
    }

    return {
      item_id: item.id,
      item_name: item.item_name,
      letters: letterStockData,
      updated_at: item.updated_at,
    };
  } catch (error) {
    console.error('Failed to get letter breakdown:', error);
    return undefined;
  }
};

export const updateLetterQuantity = async (
  itemId: string,
  letter: string,
  quantity: number,
  location?: string
): Promise<void> => {
  try {
    let query = supabase
      .from('letter_stock')
      .update({ quantity })
      .eq('inventory_item_id', itemId)
      .eq('letter', letter);

    // Add location filter if specified
    if (location && location !== 'All Stock') {
      query = query.eq('location', location);
    }

    const { error } = await query;

    if (error) {
      console.error('Error updating letter quantity:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to update letter quantity:', error);
    throw error;
  }
};

export const checkStockAvailability = async (
  plateText: string,
  plateStyle: string,
  location: string = 'Geo HQ'
): Promise<{ available: boolean; missing: string[]; insufficient: Array<{ letter: string; needed: number; available: number }> }> => {
  try {
    // Get all inventory items
    const { data: inventoryItems, error: inventoryError } = await supabase
      .from('inventory_items')
      .select('*');

    if (inventoryError) {
      throw inventoryError;
    }

    // Special handling for 4D Gel - requires BOTH 3D Gel and 4D 3mm
    if (plateStyle === '4D Gel') {
      const gelItem = inventoryItems?.find(item => item.item_name === '3D Gel Letters');
      const fourDItem = inventoryItems?.find(item => item.item_name === '4D 3mm Letters');

      if (!gelItem || !fourDItem) {
        return { available: false, missing: [], insufficient: [] };
      }

      // Parse registration to count letters needed (x2 for pair of plates)
      const letterCounts: Record<string, number> = {};
      for (const char of plateText.toUpperCase()) {
        if (/[A-Z0-9]/.test(char)) {
          letterCounts[char] = (letterCounts[char] || 0) + 1;
        }
      }

      // Double all counts for pair of plates
      for (const letter in letterCounts) {
        letterCounts[letter] *= 2;
      }

      // Get breakdowns for both inventory types
      const gelBreakdown = await getLetterBreakdown(gelItem.id, location);
      const fourDBreakdown = await getLetterBreakdown(fourDItem.id, location);

      if (!gelBreakdown || !fourDBreakdown) {
        return { available: false, missing: [], insufficient: [] };
      }

      // Check availability for both types
      const missing: string[] = [];
      const insufficient: Array<{ letter: string; needed: number; available: number }> = [];

      for (const [letter, needed] of Object.entries(letterCounts)) {
        // Check 3D Gel stock
        const gelLetter = gelBreakdown.letters.find(l => l.letter === letter && l.location === location);
        if (!gelLetter) {
          missing.push(`${letter} (3D Gel)`);
        } else if (gelLetter.quantity < needed) {
          insufficient.push({
            letter: `${letter} (3D Gel)`,
            needed,
            available: gelLetter.quantity
          });
        }

        // Check 4D 3mm stock
        const fourDLetter = fourDBreakdown.letters.find(l => l.letter === letter && l.location === location);
        if (!fourDLetter) {
          missing.push(`${letter} (4D 3mm)`);
        } else if (fourDLetter.quantity < needed) {
          insufficient.push({
            letter: `${letter} (4D 3mm)`,
            needed,
            available: fourDLetter.quantity
          });
        }
      }

      const available = missing.length === 0 && insufficient.length === 0;
      return { available, missing, insufficient };
    }

    // Standard handling for other plate styles
    const inventoryItem = inventoryItems?.find(item =>
      item.item_name === plateStyle ||
      item.item_name.includes(plateStyle.replace(' Letters', ''))
    );

    if (!inventoryItem) {
      return { available: false, missing: [], insufficient: [] };
    }

    // Parse registration to count letters needed (x2 for pair of plates)
    const letterCounts: Record<string, number> = {};
    for (const char of plateText.toUpperCase()) {
      if (/[A-Z0-9]/.test(char)) {
        letterCounts[char] = (letterCounts[char] || 0) + 1;
      }
    }

    // Double all counts for pair of plates
    for (const letter in letterCounts) {
      letterCounts[letter] *= 2;
    }

    // Get current letter breakdown filtered by location
    const breakdown = await getLetterBreakdown(inventoryItem.id, location);
    if (!breakdown) {
      return { available: false, missing: [], insufficient: [] };
    }

    // Check availability
    const missing: string[] = [];
    const insufficient: Array<{ letter: string; needed: number; available: number }> = [];

    for (const [letter, needed] of Object.entries(letterCounts)) {
      const currentLetter = breakdown.letters.find(l => l.letter === letter && l.location === location);
      if (!currentLetter) {
        missing.push(letter);
      } else if (currentLetter.quantity < needed) {
        insufficient.push({
          letter,
          needed,
          available: currentLetter.quantity
        });
      }
    }

    const available = missing.length === 0 && insufficient.length === 0;

    return { available, missing, insufficient };
  } catch (error) {
    console.error('Failed to check stock availability:', error);
    return { available: false, missing: [], insufficient: [] };
  }
};

export const restoreStockForOrder = async (order: Order): Promise<void> => {
  try {
    const orderLocation = order.location || 'Geo HQ'; // Default to Geo HQ if location not set

    // Get all inventory items
    const { data: inventoryItems, error: inventoryError } = await supabase
      .from('inventory_items')
      .select('*');

    if (inventoryError) {
      console.error('Error fetching inventory items:', inventoryError);
      throw inventoryError;
    }

    // Parse registration to count letters needed
    // Multiply by 2 since each sale is for a PAIR of plates
    const letterCounts: Record<string, number> = {};
    for (const char of order.plate_text.toUpperCase()) {
      if (/[A-Z0-9]/.test(char)) {
        letterCounts[char] = (letterCounts[char] || 0) + 1;
      }
    }

    // Double all counts for pair of plates
    for (const letter in letterCounts) {
      letterCounts[letter] *= 2;
    }

    // Special handling for 4D Gel - restore BOTH 3D Gel and 4D 3mm
    if (order.plate_style === '4D Gel') {
      const gelItem = inventoryItems?.find(item => item.item_name === '3D Gel Letters');
      const fourDItem = inventoryItems?.find(item => item.item_name === '4D 3mm Letters');

      if (!gelItem || !fourDItem) {
        console.warn(`Missing inventory items for 4D Gel order: ${order.id}`);
        return;
      }

      // Get breakdowns for both types
      const gelBreakdown = await getLetterBreakdown(gelItem.id, orderLocation);
      const fourDBreakdown = await getLetterBreakdown(fourDItem.id, orderLocation);

      if (!gelBreakdown || !fourDBreakdown) {
        console.warn(`No letter breakdown found for 4D Gel items at location: ${orderLocation}`);
        return;
      }

      // Restore to 3D Gel stock
      for (const [letter, count] of Object.entries(letterCounts)) {
        const gelLetter = gelBreakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
        if (gelLetter) {
          const newQty = gelLetter.quantity + count;
          await updateLetterQuantity(gelItem.id, letter, newQty, orderLocation);
        }
      }

      // Restore to 4D 3mm stock
      for (const [letter, count] of Object.entries(letterCounts)) {
        const fourDLetter = fourDBreakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
        if (fourDLetter) {
          const newQty = fourDLetter.quantity + count;
          await updateLetterQuantity(fourDItem.id, letter, newQty, orderLocation);
        }
      }

      return;
    }

    // Standard handling for other plate styles
    const inventoryItem = inventoryItems?.find(item =>
      item.item_name === order.plate_style ||
      item.item_name.includes(order.plate_style.replace(' Letters', ''))
    );

    if (!inventoryItem) {
      console.warn(`No inventory item found for plate style: ${order.plate_style}`);
      return;
    }

    // Get current letter breakdown for the specific location
    const breakdown = await getLetterBreakdown(inventoryItem.id, orderLocation);
    if (!breakdown) {
      console.warn(`No letter breakdown found for item: ${inventoryItem.id} at location: ${orderLocation}`);
      return;
    }

    // Restore (add back) each letter at the specific location
    for (const [letter, count] of Object.entries(letterCounts)) {
      const currentLetter = breakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
      if (currentLetter) {
        const newQty = currentLetter.quantity + count;
        await updateLetterQuantity(inventoryItem.id, letter, newQty, orderLocation);
      }
    }
  } catch (error) {
    console.error('Failed to restore stock for order:', error);
    throw error;
  }
};

export const depleteStockForOrder = async (order: Order): Promise<void> => {
  try {
    const orderLocation = order.location || 'Geo HQ'; // Default to Geo HQ if location not set

    // Get all inventory items
    const { data: inventoryItems, error: inventoryError } = await supabase
      .from('inventory_items')
      .select('*');

    if (inventoryError) {
      console.error('Error fetching inventory items:', inventoryError);
      throw inventoryError;
    }

    // Parse registration to count letters needed
    // Multiply by 2 since each sale is for a PAIR of plates
    const letterCounts: Record<string, number> = {};
    for (const char of order.plate_text.toUpperCase()) {
      if (/[A-Z0-9]/.test(char)) {
        letterCounts[char] = (letterCounts[char] || 0) + 1;
      }
    }

    // Double all counts for pair of plates
    for (const letter in letterCounts) {
      letterCounts[letter] *= 2;
    }

    // Special handling for 4D Gel - deplete BOTH 3D Gel and 4D 3mm
    if (order.plate_style === '4D Gel') {
      const gelItem = inventoryItems?.find(item => item.item_name === '3D Gel Letters');
      const fourDItem = inventoryItems?.find(item => item.item_name === '4D 3mm Letters');

      if (!gelItem || !fourDItem) {
        console.warn(`Missing inventory items for 4D Gel order: ${order.id}`);
        return;
      }

      // Get breakdowns for both types
      const gelBreakdown = await getLetterBreakdown(gelItem.id, orderLocation);
      const fourDBreakdown = await getLetterBreakdown(fourDItem.id, orderLocation);

      if (!gelBreakdown || !fourDBreakdown) {
        console.warn(`No letter breakdown found for 4D Gel items at location: ${orderLocation}`);
        return;
      }

      // Deplete from 3D Gel stock
      for (const [letter, count] of Object.entries(letterCounts)) {
        const gelLetter = gelBreakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
        if (gelLetter) {
          const newQty = Math.max(0, gelLetter.quantity - count);
          await updateLetterQuantity(gelItem.id, letter, newQty, orderLocation);
        }
      }

      // Deplete from 4D 3mm stock
      for (const [letter, count] of Object.entries(letterCounts)) {
        const fourDLetter = fourDBreakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
        if (fourDLetter) {
          const newQty = Math.max(0, fourDLetter.quantity - count);
          await updateLetterQuantity(fourDItem.id, letter, newQty, orderLocation);
        }
      }

      return;
    }

    // Standard handling for other plate styles
    const inventoryItem = inventoryItems?.find(item =>
      item.item_name === order.plate_style ||
      item.item_name.includes(order.plate_style.replace(' Letters', ''))
    );

    if (!inventoryItem) {
      console.warn(`No inventory item found for plate style: ${order.plate_style}`);
      return;
    }

    // Get current letter breakdown for the specific location
    const breakdown = await getLetterBreakdown(inventoryItem.id, orderLocation);
    if (!breakdown) {
      console.warn(`No letter breakdown found for item: ${inventoryItem.id} at location: ${orderLocation}`);
      return;
    }

    // Deplete each letter at the specific location
    for (const [letter, count] of Object.entries(letterCounts)) {
      const currentLetter = breakdown.letters.find(l => l.letter === letter && l.location === orderLocation);
      if (currentLetter) {
        const newQty = Math.max(0, currentLetter.quantity - count);
        await updateLetterQuantity(inventoryItem.id, letter, newQty, orderLocation);
      }
    }
  } catch (error) {
    console.error('Failed to deplete stock for order:', error);
    throw error;
  }
};

// ============================================
// ORDER FUNCTIONS
// ============================================
export const getOrders = async (): Promise<Order[]> => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Failed to get orders:', error);
    return [];
  }
};

export const addOrder = async (
  order: Omit<Order, 'id' | 'created_at' | 'updated_at'>
): Promise<Order> => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .insert([order])
      .select()
      .single();

    if (error) {
      console.error('Error adding order:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to add order:', error);
    throw error;
  }
};

export const updateOrder = async (
  id: string,
  updates: Partial<Order>
): Promise<void> => {
  try {
    const { error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('Error updating order:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to update order:', error);
    throw error;
  }
};

export const deleteOrder = async (id: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting order:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to delete order:', error);
    throw error;
  }
};

// ============================================
// EXPENDITURE FUNCTIONS
// ============================================

// Helper function to expand recurring expenditures into individual entries
const expandRecurringExpenditures = (expenditures: Expenditure[]): Expenditure[] => {
  const expanded: Expenditure[] = [];
  const now = new Date();

  expenditures.forEach((exp) => {
    if (!exp.is_recurring || !exp.recurring_frequency) {
      // Non-recurring expenditure, add as-is
      expanded.push(exp);
      return;
    }

    // For recurring expenditures, generate entries for each period
    const startDate = new Date(exp.created_at);
    const endDate = exp.recurring_until_date ? new Date(exp.recurring_until_date) : now;

    // Start from the creation date and generate entries
    let currentDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    let periodIndex = 0;

    while (currentDate <= endDate && currentDate <= now) {
      // Create a virtual expenditure entry for this period
      const isFirstEntry = periodIndex === 0;

      expanded.push({
        ...exp,
        // Use a unique ID for virtual entries, keep original for the first one
        id: isFirstEntry ? exp.id : `${exp.id}-period-${currentDate.getTime()}`,
        created_at: currentDate.toISOString(),
        is_virtual: !isFirstEntry, // Mark all except the first as virtual
        original_id: isFirstEntry ? undefined : exp.id, // Store original ID for virtual entries
      });

      periodIndex++;

      // Move to next period
      if (exp.recurring_frequency === 'monthly') {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, currentDate.getDate());
      } else if (exp.recurring_frequency === 'annually') {
        currentDate = new Date(currentDate.getFullYear() + 1, currentDate.getMonth(), currentDate.getDate());
      }
    }
  });

  return expanded;
};

export const getExpenditures = async (): Promise<Expenditure[]> => {
  try {
    const { data, error } = await supabase
      .from('expenditures')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching expenditures:', error);
      throw error;
    }

    // Expand recurring expenditures
    const expenditures = data || [];
    return expandRecurringExpenditures(expenditures);
  } catch (error) {
    console.error('Failed to get expenditures:', error);
    return [];
  }
};

export const addExpenditure = async (
  expenditure: Omit<Expenditure, 'id' | 'created_at' | 'updated_at'>
): Promise<Expenditure> => {
  try {
    const { data, error } = await supabase
      .from('expenditures')
      .insert([expenditure])
      .select()
      .single();

    if (error) {
      console.error('Error adding expenditure:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to add expenditure:', error);
    throw error;
  }
};

export const updateExpenditure = async (
  id: string,
  updates: Partial<Expenditure>
): Promise<void> => {
  try {
    const { error } = await supabase
      .from('expenditures')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('Error updating expenditure:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to update expenditure:', error);
    throw error;
  }
};

export const deleteExpenditure = async (id: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('expenditures')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting expenditure:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to delete expenditure:', error);
    throw error;
  }
};

// ============================================
// DVLA DOCUMENT FUNCTIONS
// ============================================
export const getDVLADocuments = async (): Promise<DVLADocument[]> => {
  try {
    const { data, error } = await supabase
      .from('dvla_documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching DVLA documents:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Failed to get DVLA documents:', error);
    throw error;
  }
};

export const getDVLADocumentByOrderId = async (orderId: string): Promise<DVLADocument | null> => {
  try {
    const { data, error } = await supabase
      .from('dvla_documents')
      .select('*')
      .eq('order_id', orderId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
      console.error('Error fetching DVLA document:', error);
      throw error;
    }

    return data || null;
  } catch (error) {
    console.error('Failed to get DVLA document:', error);
    return null;
  }
};

export const addDVLADocument = async (
  document: Omit<DVLADocument, 'id' | 'created_at' | 'updated_at'>
): Promise<DVLADocument> => {
  try {
    const { data, error } = await supabase
      .from('dvla_documents')
      .insert([document])
      .select()
      .single();

    if (error) {
      console.error('Error adding DVLA document:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to add DVLA document:', error);
    throw error;
  }
};

export const updateDVLADocument = async (id: string, updates: Partial<DVLADocument>): Promise<void> => {
  try {
    const { error } = await supabase
      .from('dvla_documents')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('Error updating DVLA document:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to update DVLA document:', error);
    throw error;
  }
};

export const deleteDVLADocument = async (id: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('dvla_documents')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting DVLA document:', error);
      throw error;
    }
  } catch (error) {
    console.error('Failed to delete DVLA document:', error);
    throw error;
  }
};
