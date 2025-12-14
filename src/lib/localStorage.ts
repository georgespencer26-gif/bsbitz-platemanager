// Local storage keys
const INVENTORY_KEY = 'plateflow_inventory';
const ORDERS_KEY = 'plateflow_orders';
const EXPENDITURES_KEY = 'plateflow_expenditures';
const LETTER_BREAKDOWN_KEY = 'plateflow_letter_breakdown';

export interface LetterStock {
  letter: string;
  quantity: number;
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
  created_at: string;
  updated_at: string;
}

export interface Expenditure {
  id: string;
  name: string;
  description?: string;
  amount: string;
  created_at: string;
  updated_at: string;
}

// Initialize with sample data if empty
const initializeData = () => {
  if (!localStorage.getItem(INVENTORY_KEY)) {
    const sampleInventory: InventoryItem[] = [
      {
        id: '1',
        item_name: '3D Gel Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: '2',
        item_name: '4D 3mm Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: '3',
        item_name: '4D 5mm Letters',
        item_type: 'Letters',
        quantity: 0,
        reorder_level: 100,
        unit: 'pieces',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(sampleInventory));
  }

  if (!localStorage.getItem(ORDERS_KEY)) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify([]));
  }

  if (!localStorage.getItem(EXPENDITURES_KEY)) {
    localStorage.setItem(EXPENDITURES_KEY, JSON.stringify([]));
  }
};

// Inventory functions
export const getInventory = (): InventoryItem[] => {
  initializeData();
  const data = localStorage.getItem(INVENTORY_KEY);
  return data ? JSON.parse(data) : [];
};

export const updateInventoryItem = (id: string, updates: Partial<InventoryItem>): void => {
  const inventory = getInventory();
  const index = inventory.findIndex(item => item.id === id);
  if (index !== -1) {
    inventory[index] = {
      ...inventory[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  }
};

export const addInventoryItem = (item: Omit<InventoryItem, 'id' | 'created_at' | 'updated_at'>): InventoryItem => {
  const inventory = getInventory();
  const newItem: InventoryItem = {
    ...item,
    id: Date.now().toString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  inventory.push(newItem);
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  return newItem;
};

export const resetInventory = (): void => {
  localStorage.removeItem(INVENTORY_KEY);
  localStorage.removeItem(LETTER_BREAKDOWN_KEY); // Also reset letter breakdown data
  initializeData();
  initializeLetterBreakdown();
};

// Order functions
export const getOrders = (): Order[] => {
  initializeData();
  const data = localStorage.getItem(ORDERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const addOrder = (order: Omit<Order, 'id' | 'created_at' | 'updated_at'>): Order => {
  const orders = getOrders();
  const newOrder: Order = {
    ...order,
    id: Date.now().toString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  orders.push(newOrder);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  return newOrder;
};

export const updateOrder = (id: string, updates: Partial<Order>): void => {
  const orders = getOrders();
  const index = orders.findIndex(order => order.id === id);
  if (index !== -1) {
    orders[index] = {
      ...orders[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }
};

export const deleteOrder = (id: string): void => {
  const orders = getOrders();
  const filtered = orders.filter(order => order.id !== id);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(filtered));
};

// Expenditure functions
export const getExpenditures = (): Expenditure[] => {
  initializeData();
  const data = localStorage.getItem(EXPENDITURES_KEY);
  return data ? JSON.parse(data) : [];
};

export const addExpenditure = (expenditure: Omit<Expenditure, 'id' | 'created_at' | 'updated_at'>): Expenditure => {
  const expenditures = getExpenditures();
  const newExpenditure: Expenditure = {
    ...expenditure,
    id: Date.now().toString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  expenditures.push(newExpenditure);
  localStorage.setItem(EXPENDITURES_KEY, JSON.stringify(expenditures));
  return newExpenditure;
};

export const updateExpenditure = (id: string, updates: Partial<Expenditure>): void => {
  const expenditures = getExpenditures();
  const index = expenditures.findIndex(exp => exp.id === id);
  if (index !== -1) {
    expenditures[index] = {
      ...expenditures[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem(EXPENDITURES_KEY, JSON.stringify(expenditures));
  }
};

export const deleteExpenditure = (id: string): void => {
  const expenditures = getExpenditures();
  const filtered = expenditures.filter(exp => exp.id !== id);
  localStorage.setItem(EXPENDITURES_KEY, JSON.stringify(filtered));
};

// Letter Breakdown functions
const generateRandomQuantity = () => {
  // 80% chance of 7-10 pieces, 20% chance of low stock (1-3 pieces)
  const isLowStock = Math.random() < 0.2;
  if (isLowStock) {
    return Math.floor(Math.random() * 3) + 1; // 1-3 pieces
  }
  return Math.floor(Math.random() * 4) + 7; // 7-10 pieces
};

const initializeLetterBreakdown = () => {
  if (!localStorage.getItem(LETTER_BREAKDOWN_KEY)) {
    // Letters A-Z excluding O and Q, plus numbers 0-9
    const letters = 'ABCDEFGHIJKLMNPRSTUVWXYZ'.split('');
    const numbers = '0123456789'.split('');
    const allCharacters = [...letters, ...numbers];

    const breakdowns: LetterBreakdown[] = [
      {
        item_id: '1',
        item_name: '3D Gel Letters',
        letters: allCharacters.map(char => ({
          letter: char,
          quantity: generateRandomQuantity(),
        })),
        updated_at: new Date().toISOString(),
      },
      {
        item_id: '2',
        item_name: '4D 3mm Letters',
        letters: allCharacters.map(char => ({
          letter: char,
          quantity: generateRandomQuantity(),
        })),
        updated_at: new Date().toISOString(),
      },
      {
        item_id: '3',
        item_name: '4D 5mm Letters',
        letters: allCharacters.map(char => ({
          letter: char,
          quantity: generateRandomQuantity(),
        })),
        updated_at: new Date().toISOString(),
      },
    ];
    localStorage.setItem(LETTER_BREAKDOWN_KEY, JSON.stringify(breakdowns));
  }
};

export const getLetterBreakdown = (itemId: string): LetterBreakdown | undefined => {
  initializeLetterBreakdown();
  const data = localStorage.getItem(LETTER_BREAKDOWN_KEY);
  if (!data) return undefined;
  const breakdowns: LetterBreakdown[] = JSON.parse(data);
  return breakdowns.find(b => b.item_id === itemId);
};

export const updateLetterQuantity = (itemId: string, letter: string, quantity: number): void => {
  const data = localStorage.getItem(LETTER_BREAKDOWN_KEY);
  if (!data) return;
  const breakdowns: LetterBreakdown[] = JSON.parse(data);
  const breakdown = breakdowns.find(b => b.item_id === itemId);
  if (breakdown) {
    const letterStock = breakdown.letters.find(l => l.letter === letter);
    if (letterStock) {
      letterStock.quantity = quantity;
      breakdown.updated_at = new Date().toISOString();
      localStorage.setItem(LETTER_BREAKDOWN_KEY, JSON.stringify(breakdowns));
    }
  }
};
