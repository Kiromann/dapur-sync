import PocketBase from 'pocketbase';

export const pb = new PocketBase(
  import.meta.env.VITE_PB_URL || 'http://127.0.0.1:8090'
);

pb.autoCancellation(false);

export type OrderStatus = 'Pending' | 'Preparing' | 'Ready' | 'Dispatched';

export interface OrderItem {
  menu_id?: string;
  name: string;
  qty: number;
  note?: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  table_number: string;
  items: OrderItem[];
  status: OrderStatus;
  notes: string;
  version: number;
  created: string;
  updated: string;
}

export interface MenuRecord {
  id: string;
  name: string;
  category: 'Food' | 'Drink' | 'Dessert';
  price: number;
  is_available: boolean;
  inventory_id?: string;
  created: string;
  updated: string;
}

export interface InventoryRecord {
  id: string;
  item_name: string;
  stock_qty: number;
  min_threshold: number;
  unit: string;
  created: string;
  updated: string;
}

export interface IntegrationEventRecord {
  id: string;
  event_id: string;
  type: 'STOCK_ALERT' | 'ORDER_SYNC' | 'WEBHOOK';
  message: string;
  payload: Record<string, unknown>;
  created: string;
}