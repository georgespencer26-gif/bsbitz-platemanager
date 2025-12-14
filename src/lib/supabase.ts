import { createClient } from '@supabase/supabase-js';

// Get environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables:', {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseAnonKey
  });
  throw new Error(
    'Missing Supabase environment variables. Please check your .env file. Need VITE_SUPABASE_URL and either VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_KEY'
  );
}

// Create and export Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Database types (based on your schema)
export interface Database {
  public: {
    Tables: {
      inventory_items: {
        Row: {
          id: string;
          item_name: string;
          item_type: string;
          quantity: number;
          reorder_level: number;
          unit: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          item_name: string;
          item_type: string;
          quantity?: number;
          reorder_level?: number;
          unit?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          item_name?: string;
          item_type?: string;
          quantity?: number;
          reorder_level?: number;
          unit?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      letter_stock: {
        Row: {
          id: string;
          inventory_item_id: string;
          letter: string;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          inventory_item_id: string;
          letter: string;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          inventory_item_id?: string;
          letter?: string;
          quantity?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_name: string;
          phone: string | null;
          plate_text: string;
          plate_size: string;
          plate_style: string;
          tint: string | null;
          sticky_pads: string | null;
          border: string | null;
          custom_spacing: string | null;
          income: string | null;
          expenditure: string | null;
          email: string | null;
          point_of_sale: string | null;
          paid: boolean;
          address: string | null;
          notes: string | null;
          quantity: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          customer_name: string;
          phone?: string | null;
          plate_text: string;
          plate_size: string;
          plate_style: string;
          tint?: string | null;
          sticky_pads?: string | null;
          border?: string | null;
          custom_spacing?: string | null;
          income?: string | null;
          expenditure?: string | null;
          email?: string | null;
          point_of_sale?: string | null;
          paid?: boolean;
          address?: string | null;
          notes?: string | null;
          quantity?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          customer_name?: string;
          phone?: string | null;
          plate_text?: string;
          plate_size?: string;
          plate_style?: string;
          tint?: string | null;
          sticky_pads?: string | null;
          border?: string | null;
          custom_spacing?: string | null;
          income?: string | null;
          expenditure?: string | null;
          email?: string | null;
          point_of_sale?: string | null;
          paid?: boolean;
          address?: string | null;
          notes?: string | null;
          quantity?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      expenditures: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          amount: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          amount: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          amount?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
