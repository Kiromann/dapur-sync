import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  pb,
  OrderRecord,
  OrderStatus,
  MenuRecord,
  InventoryRecord,
  IntegrationEventRecord,
} from '../lib/pb';

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      return await pb.collection('orders').getFullList<OrderRecord>({
        sort: 'created',
      });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['updateOrderStatus'],
    mutationFn: async ({
      id,
      status,
      currentVersion,
    }: {
      id: string;
      status: OrderStatus;
      currentVersion: number;
    }) => {
      // Conflict Guard: cek versi terbaru di server sebelum overwrite
      const latestOnServer = await pb.collection('orders').getOne<OrderRecord>(id);
      if ((latestOnServer.version ?? 1) > currentVersion) {
        throw new Error(
          `VERSION_CONFLICT: Order ${latestOnServer.order_number} sudah diperbarui ke v${latestOnServer.version} oleh perangkat lain.`
        );
      }

      return await pb.collection('orders').update<OrderRecord>(id, {
        status,
        version: currentVersion + 1,
      });
    },
    onMutate: async ({ id, status, currentVersion }) => {
      await queryClient.cancelQueries({ queryKey: ['orders'] });
      const previousOrders = queryClient.getQueryData<OrderRecord[]>(['orders']);

      queryClient.setQueryData<OrderRecord[]>(['orders'], (old) =>
        old
          ? old.map((order) =>
              order.id === id
                ? { ...order, status, version: currentVersion + 1 }
                : order
            )
          : []
      );

      return { previousOrders };
    },
    onError: (err: Error, _variables, context) => {
      if (context?.previousOrders) {
        queryClient.setQueryData(['orders'], context.previousOrders);
      }
      if (err.message.includes('VERSION_CONFLICT')) {
        alert(err.message);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useMenus() {
  return useQuery({
    queryKey: ['menus'],
    queryFn: async () => {
      return await pb.collection('menus').getFullList<MenuRecord>({
        sort: 'name',
      });
    },
  });
}

export function useInventory() {
  return useQuery({
    queryKey: ['inventory'],
    queryFn: async () => {
      return await pb.collection('inventory').getFullList<InventoryRecord>({
        sort: 'item_name',
      });
    },
  });
}

// --- MUTASI MENU & STOK (FASE 2) ---

export function useCreateMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      category: 'Food' | 'Drink' | 'Dessert';
      price: number;
      is_available: boolean;
      inventory_id?: string;
    }) => {
      return await pb.collection('menus').create<MenuRecord>(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menus'] });
    },
  });
}

export function useToggleMenuAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      is_available,
    }: {
      id: string;
      is_available: boolean;
    }) => {
      return await pb.collection('menus').update<MenuRecord>(id, {
        is_available,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menus'] });
    },
  });
}

export function useCreateInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      item_name: string;
      stock_qty: number;
      min_threshold: number;
      unit: string;
    }) => {
      return await pb.collection('inventory').create<InventoryRecord>(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

export function useUpdateInventoryQty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      stock_qty,
    }: {
      id: string;
      stock_qty: number;
    }) => {
      const prev = await pb.collection('inventory').getOne<InventoryRecord>(id);
      const nextQty = Math.max(0, stock_qty);

      const updated = await pb.collection('inventory').update<InventoryRecord>(id, {
        stock_qty: nextQty,
      });

      // 1. Trigger STOCK_ALERT jika stok baru saja turun menyentuh/di bawah batas minimal
      if (prev.stock_qty > prev.min_threshold && nextQty <= prev.min_threshold) {
        await pb.collection('integration_events').create({
          event_id: `evt_stock_low_${id}_${Date.now()}`,
          type: 'STOCK_ALERT',
          message: `Stock for ${prev.item_name} is low (${nextQty} ${prev.unit} remaining, minimum threshold ${prev.min_threshold})`,
          payload: {
            inventory_id: id,
            current_qty: nextQty,
            min_threshold: prev.min_threshold,
          },
        });
      }

      // 2. Trigger log pemulihan jika stok sebelumnya menipis dan kini sudah aman kembali
      if (prev.stock_qty <= prev.min_threshold && nextQty > prev.min_threshold) {
        await pb.collection('integration_events').create({
          event_id: `evt_stock_ok_${id}_${Date.now()}`,
          type: 'ORDER_SYNC',
          message: `Stock for ${prev.item_name} is back to normal (${nextQty} ${prev.unit})`,
          payload: {
            inventory_id: id,
            current_qty: nextQty,
          },
        });
      }

      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['integration_events'] });
    },
  });
}

export function useIntegrationEvents() {
  return useQuery({
    queryKey: ['integration_events'],
    queryFn: async () => {
      return await pb
        .collection('integration_events')
        .getFullList<IntegrationEventRecord>({
          sort: '-created',
        });
    },
  });
}

export function useUpdateMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<MenuRecord>;
    }) => {
      return await pb.collection('menus').update<MenuRecord>(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menus'] });
    },
  });
}

export function useDeleteMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      return await pb.collection('menus').delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menus'] });
    },
  });
}

export function useSimulatePosOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tableNumber,
      source,
      notes,
      selectedItems,
    }: {
      tableNumber: string;
      source: 'POS Cashier' | 'GrabFood' | 'GoFood';
      notes: string;
      selectedItems: {
        menu: MenuRecord;
        qty: number;
        note: string;
      }[];
    }) => {
      const orderNumber = `ORD-${Math.floor(100 + Math.random() * 900)}`;

      // 1. Buat record pesanan baru di 'orders'
      const createdOrder = await pb.collection('orders').create<OrderRecord>({
        order_number: orderNumber,
        table_number: source === 'POS Cashier' ? tableNumber || 'Takeaway' : source,
        status: 'Pending',
        notes,
        version: 1,
        items: selectedItems.map((i) => ({
          menu_id: i.menu.id,
          name: i.menu.name,
          qty: i.qty,
          note: i.note,
        })),
      });

      // 2. Catat log Webhook / POS masuk di 'integration_events'
      await pb.collection('integration_events').create({
        event_id: `evt_ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        type: source === 'POS Cashier' ? 'ORDER_SYNC' : 'WEBHOOK',
        message: `New order ${orderNumber} received from ${source} (${selectedItems.length} items)`,
        payload: {
          order_id: createdOrder.id,
          order_number: orderNumber,
          source,
        },
      });

      // 3. Potong stok bahan baku & picu STOCK_ALERT jika stok menipis
      for (const item of selectedItems) {
        if (!item.menu.inventory_id) continue;

        const inv = await pb
          .collection('inventory')
          .getOne<InventoryRecord>(item.menu.inventory_id);

        const newQty = Math.max(0, inv.stock_qty - item.qty);

        await pb.collection('inventory').update(inv.id, {
          stock_qty: newQty,
        });

        if (newQty <= inv.min_threshold) {
          await pb.collection('integration_events').create({
            event_id: `evt_stock_${inv.id}_${Date.now()}`,
            type: 'STOCK_ALERT',
            message: `Stock for ${inv.item_name} is low (${newQty} ${inv.unit} remaining, minimum threshold ${inv.min_threshold})`,
            payload: {
              inventory_id: inv.id,
              current_qty: newQty,
              min_threshold: inv.min_threshold,
            },
          });
        }
      }

      return createdOrder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['integration_events'] });
    },
  });
}