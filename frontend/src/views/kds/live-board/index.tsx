import { useState, useEffect } from 'react';
import { useOrders, useUpdateOrderStatus, useMenus,
  useSimulatePosOrder } from '../../../hooks/useKdsData';
import { MenuRecord } from '../../../lib/pb';
import { OrderRecord, OrderStatus } from '../../../lib/pb';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '../../../components/ui/card';
import { Clock, ChefHat, CheckCircle2, Send, X, Plus, ShoppingBag } from 'lucide-react';
import { useOrderWebSocket } from '../../../hooks/useOrderWebSocket';
import { useIsMutating, onlineManager } from '@tanstack/react-query';

const COLUMNS: { status: OrderStatus; title: string; badgeColor: string; nextStatus?: OrderStatus; nextLabel?: string }[] = [
  { status: 'Pending', title: 'Pending', badgeColor: 'bg-amber-500 text-white', nextStatus: 'Preparing', nextLabel: 'Start Cooking' },
  { status: 'Preparing', title: 'Preparing', badgeColor: 'bg-blue-600 text-white', nextStatus: 'Ready', nextLabel: 'Mark as Ready' },
  { status: 'Ready', title: 'Ready', badgeColor: 'bg-emerald-600 text-white', nextStatus: 'Dispatched', nextLabel: 'Dispatch / Complete' },
  { status: 'Dispatched', title: 'Dispatched', badgeColor: 'bg-neutral-600 text-white' },
];

// Tambahkan pemetaan status sebelumnya di bagian atas file:
const PREV_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  Preparing: { status: 'Pending', label: 'Move Back to Pending' },
  Ready: { status: 'Preparing', label: 'Move Back to Preparing' },
  Dispatched: { status: 'Ready', label: 'Move Back to Ready' },
};

export default function LiveBoard() {
  const { data: orders = [], isLoading, isError } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const { data: menus = [] } = useMenus();
  const simulatePos = useSimulatePosOrder();

  const [openPosModal, setOpenPosModal] = useState(false);
  const [orderSource, setOrderSource] = useState<'POS Cashier' | 'GrabFood' | 'GoFood'>('POS Cashier');
  const [tableNum, setTableNum] = useState('Table 01');
  const [orderNotes, setOrderNotes] = useState('');
  const [cart, setCart] = useState<Record<string, { qty: number; note: string }>>({});

  const availableMenus = menus.filter((m) => m.is_available);

  const updateCartQty = (menuId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[menuId]?.qty || 0;
      const nextQty = Math.max(0, current + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[menuId];
        return copy;
      }
      return {
        ...prev,
        [menuId]: { qty: nextQty, note: prev[menuId]?.note || '' },
      };
    });
  };

  const handleSubmitPosOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedItems = Object.entries(cart)
      .map(([menuId, val]) => {
        const menu = menus.find((m) => m.id === menuId);
        return menu ? { menu, qty: val.qty, note: val.note } : null;
      })
      .filter((x): x is { menu: MenuRecord; qty: number; note: string } => x !== null);

    if (selectedItems.length === 0) return;

    simulatePos.mutate(
      {
        tableNumber: tableNum,
        source: orderSource,
        notes: orderNotes,
        selectedItems,
      },
      {
        onSuccess: () => {
          setCart({});
          setOrderNotes('');
          setOpenPosModal(false);
        },
      }
    );
  };

  const { status: wsStatus, retryCount, reconnectNow } = useOrderWebSocket();

  // Ganti baris pendingSyncCount yang lama dengan ini agar mutasi yang dijeda (paused) ikut terhitung:
  const pendingSyncCount = useIsMutating({
    mutationKey: ['updateOrderStatus'],
    predicate: (mutation) =>
      mutation.state.status === 'pending' || mutation.state.isPaused,
  });

  const [isOnline, setIsOnline] = useState(() => onlineManager.isOnline());
  useEffect(() => {
    return onlineManager.subscribe(() => setIsOnline(onlineManager.isOnline()));
  }, []);


  if (isLoading) return <div className="p-6 text-lg font-medium">Loading kitchen queue...</div>;
  if (isError) return <div className="p-6 text-red-600">Failed to connect to PocketBase (port 8090).</div>;

  return (
    <div className="p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight xl:text-2xl">
            Live Kitchen Board
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Tap a ticket for details, or press the button below to change its status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="px-3 py-1.5 text-xs sm:text-sm">
            Total Tickets: {orders.length}
          </Badge>
          {(!isOnline || pendingSyncCount > 0) && (
            <Badge variant="destructive" className="px-3 py-1.5 text-xs sm:text-sm">
              {!isOnline ? 'Offline Mode' : 'Syncing'} • Pending Sync: {pendingSyncCount}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <Button className="h-11 px-4 font-bold" onClick={() => setOpenPosModal(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Simulate POS Order
        </Button>
      </div>

      {/* Banner Status Koneksi WebSocket */}
      {(wsStatus === 'DISCONNECTED' || wsStatus === 'SIMULATED_DROP') && (
      <div className="mb-4 flex flex-col justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-sm text-amber-800 dark:text-amber-200 sm:flex-row sm:items-center">
        <div className="font-medium">
          {wsStatus === 'SIMULATED_DROP'
            ? `Network simulation dropped (Code 4001). Attempting to reconnect (Attempt #${retryCount})...`
            : `Live Board connection dropped (${wsStatus}). Attempting to reconnect (Attempt #${retryCount})...`}
        </div>
        <Button size="sm" variant="outline" className="h-9 shrink-0" onClick={reconnectNow}>
          Reconnect Now
        </Button>
      </div>
    )}

      {/* Grid 4 Kolom Status */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 h-auto xl:h-[calc(100vh-215px)] min-h-0">
        {COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.status);
          return (
            <div key={col.status} className="flex flex-col h-[380px] xl:h-full min-h-0 overflow-hidden rounded-xl border border-border bg-muted/30 p-3">
              <div className="mb-3 flex shrink-0 items-center justify-between px-1">
                <span className="font-bold">{col.title}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${col.badgeColor}`}>
                  {colOrders.length}
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
                {colOrders.map((order) => (
                  <Card
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="cursor-pointer border-2 transition-colors hover:border-primary"
                  >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <div>
                        <span className="text-lg font-extrabold">{order.order_number}</span>
                        <p className="text-xs font-medium text-muted-foreground">{order.table_number || 'Takeaway'}</p>
                      </div>
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> v{order.version}
                      </Badge>
                    </CardHeader>

                    <CardContent className="pb-3">
                      <ul className="space-y-1.5 text-sm">
                        {order.items?.map((item, idx) => (
                          <li key={idx} className="flex flex-col border-b border-dashed pb-1 last:border-none">
                            <span className="font-semibold">
                              {item.qty}x {item.name}
                            </span>
                            {item.note && (
                              <span className="text-xs italic text-amber-600 dark:text-amber-400">
                                Note: {item.note}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {order.notes && (
                        <div className="mt-2 rounded bg-amber-500/10 p-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                          Note: {order.notes}
                        </div>
                      )}
                    </CardContent>

                    {col.nextStatus && (
                      <CardFooter className="pt-0">
                        <Button
                          className="h-12 w-full text-base font-bold" // >= 44px, mudah disentuh
                          onClick={(e) => {
                            e.stopPropagation(); // cegah drawer terbuka saat klik tombol aksi
                            updateStatus.mutate({
                              id: order.id,
                              status: col.nextStatus!,
                              currentVersion: order.version || 1,
                            });
                          }}
                        >
                          {col.status === 'Pending' && <ChefHat className="mr-2 h-5 w-5" />}
                          {col.status === 'Preparing' && <CheckCircle2 className="mr-2 h-5 w-5" />}
                          {col.status === 'Ready' && <Send className="mr-2 h-5 w-5" />}
                          {col.nextLabel}
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                ))}

                {colOrders.length === 0 && (
                  <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                    No orders
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Drawer Detail Order */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setSelectedOrder(null)}>
          <div
            className="flex h-full w-full max-w-md flex-col justify-between bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold">{selectedOrder.order_number}</h2>
                  <p className="text-sm text-muted-foreground">{selectedOrder.table_number || 'Takeaway'} • Status: {selectedOrder.status}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setSelectedOrder(null)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="mt-4 space-y-3">
                <h3 className="text-sm font-semibold uppercase text-muted-foreground">Item List</h3>
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="rounded-lg border p-3">
                    <div className="font-bold">{item.qty}x {item.name}</div>
                    {item.note && <div className="mt-1 text-sm text-amber-600">Note: {item.note}</div>}
                  </div>
                ))}
                {selectedOrder.notes && (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <span className="font-semibold">Order Notes:</span> {selectedOrder.notes}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {PREV_STATUS[selectedOrder.status] && (
                <Button
                  variant="secondary"
                  className="h-12 w-full text-base font-semibold"
                  onClick={() => {
                    const prev = PREV_STATUS[selectedOrder.status]!;
                    updateStatus.mutate({
                      id: selectedOrder.id,
                      status: prev.status,
                      currentVersion: selectedOrder.version || 1,
                    });
                    setSelectedOrder(null); // tutup drawer setelah dikembalikan
                  }}
                >
                  {PREV_STATUS[selectedOrder.status]!.label}
                </Button>
              )}

              <Button variant="outline" className="h-12 w-full text-base" onClick={() => setSelectedOrder(null)}>
                Close Details
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Simulasi Order POS / GrabFood */}
      {openPosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpenPosModal(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                <h2 className="text-sm md:text-lg font-bold">POS / Delivery Order Simulation</h2>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setOpenPosModal(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmitPosOrder} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Order Source</label>
                    <select
                      value={orderSource}
                      onChange={(e) =>
                        setOrderSource(e.target.value as 'POS Cashier' | 'GrabFood' | 'GoFood')
                      }
                      className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="POS Cashier">POS Cashier</option>
                      <option value="GrabFood">GrabFood (Webhook)</option>
                      <option value="GoFood">GoFood (Webhook)</option>
                    </select>
                  </div>

                  {orderSource === 'POS Cashier' && (
                    <div>
                      <label className="mb-1 block text-sm font-medium">Table Number</label>
                      <input
                        type="text"
                        value={tableNum}
                        onChange={(e) => setTableNum(e.target.value)}
                        placeholder="Table 02 / Takeaway"
                        className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Select Available Menu ({availableMenus.length})
                  </label>
                  <div className="space-y-2 rounded-lg border p-3">
                    {availableMenus.map((menu) => {
                      const qty = cart[menu.id]?.qty || 0;
                      return (
                        <div key={menu.id} className="border-b pb-2 last:border-none last:pb-0">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold">{menu.name}</div>
                              <div className="text-xs text-muted-foreground">
                                Rp {menu.price.toLocaleString('id-ID')}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                className="h-10 w-10"
                                onClick={() => updateCartQty(menu.id, -1)}
                              >
                                -
                              </Button>
                              <span className="w-6 text-center font-bold">{qty}</span>
                              <Button
                                type="button"
                                variant="outline"
                                className="h-10 w-10"
                                onClick={() => updateCartQty(menu.id, 1)}
                              >
                                +
                              </Button>
                            </div>
                          </div>

                          {qty > 0 && (
                            <input
                              type="text"
                              placeholder="Item note (e.g. Spicy / No ice)..."
                              value={cart[menu.id]?.note || ''}
                              onChange={(e) =>
                                setCart((prev) => ({
                                  ...prev,
                                  [menu.id]: { qty, note: e.target.value },
                                }))
                              }
                              className="mt-2 h-9 w-full rounded border border-input bg-muted/40 px-2.5 text-xs"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">General Order Notes</label>
                  <input
                    type="text"
                    placeholder="Example: Complete cutlery / deliver together"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setOpenPosModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-11 font-bold"
                  disabled={Object.keys(cart).length === 0 || simulatePos.isPending}
                >
                  {simulatePos.isPending ? 'Sending...' : 'Send Order to Kitchen'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}