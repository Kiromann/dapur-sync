import { useState, useMemo } from 'react';
import { useOrders, useUpdateOrderStatus } from '../../../hooks/useKdsData';
import { OrderRecord, OrderStatus } from '../../../lib/pb';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  Clock,
} from 'lucide-react';

const STATUS_FILTERS: ('ALL' | OrderStatus)[] = [
  'ALL',
  'Pending',
  'Preparing',
  'Ready',
  'Dispatched',
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  Pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Preparing: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
  Ready: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Dispatched: 'bg-neutral-500/15 text-neutral-700 dark:text-neutral-300 border-neutral-500/30',
};

const PREV_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  Preparing: { status: 'Pending', label: 'Move Back to Pending' },
  Ready: { status: 'Preparing', label: 'Move Back to Preparing' },
  Dispatched: { status: 'Ready', label: 'Move Back to Ready' },
};

const PAGE_SIZE = 8;

export default function OrdersPage() {
  const { data: orders = [], isLoading, isError } = useOrders();
  const updateStatus = useUpdateOrderStatus();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const filteredOrders = useMemo(() => {
    return orders
      .slice()
      .reverse()
      .filter((order) => {
        const matchesStatus =
          statusFilter === 'ALL' || order.status === statusFilter;
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          order.order_number.toLowerCase().includes(q) ||
          (order.table_number && order.table_number.toLowerCase().includes(q)) ||
          order.items?.some((i) => i.name.toLowerCase().includes(q));

        return matchesStatus && matchesSearch;
      });
  }, [orders, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  if (isLoading) {
    return <div className="p-6 text-lg font-medium">Loading order data...</div>;
  }

  if (isError) {
    return (
      <div className="p-6 text-red-600">
        Failed to load the order list from PocketBase.
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orders History</h1>
          <p className="text-[10px] md:text-sm text-muted-foreground">
            Search, filter and check details of all incoming orders
          </p>
        </div>
        <Badge variant="outline" className="w-fit px-3 py-1.5 text-sm">
          Showing {filteredOrders.length} of {orders.length} orders
        </Badge>
      </div>

      {/* Toolbar Pencarian & Filter Status */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex h-10 w-full items-center gap-2.5 rounded-md border border-input bg-background px-3.5 focus-within:ring-2 focus-within:ring-ring sm:h-11 lg:max-w-sm">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            placeholder="Search ticket no., table, or menu..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="h-full w-full border-0 bg-transparent p-0 text-sm outline-none placeholder:text-muted-foreground focus:ring-0 sm:text-base"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {STATUS_FILTERS.map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              className="!h-8 !px-2.5 text-xs font-semibold sm:!h-11 sm:!px-4 sm:text-sm"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              {status === 'ALL' ? 'All Status' : status}
            </Button>
          ))}
        </div>
      </div>

      {/* Tabel Orders */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-center md:text-left text-[10px] md:text-sm">
          <thead className="border-b border-border bg-muted/50 text-[10px] md:text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3.5">Ticket No.</th>
              <th className="px-4 py-3.5">Table</th>
              <th className="px-4 py-3.5">Item Summary</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Version</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedOrders.map((order) => (
              <tr
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className="cursor-pointer transition-colors hover:bg-muted/40"
              >
                <td className="px-4 py-4 font-bold">{order.order_number}</td>
                <td className="px-4 py-4">{order.table_number || 'Takeaway'}</td>
                <td className="px-4 py-4">
                  <div className="line-clamp-1 font-medium">
                    {order.items
                      ?.map((item) => `${item.qty}x ${item.name}`)
                      .join(', ') || '-'}
                  </div>
                  {order.notes && (
                    <span className="text-[10px] md:text-xs text-amber-600 dark:text-amber-400">
                      Note: {order.notes}
                    </span>
                  )}
                </td>
                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] md:text-xs font-semibold ${
                      STATUS_BADGE[order.status]
                    }`}
                  >
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-4 text-muted-foreground">v{order.version}</td>
                <td className="px-4 py-4 text-right">
                  <Button
                    variant="outline"
                    className="h-11 px-4"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrder(order);
                    }}
                  >
                    Details
                  </Button>
                </td>
              </tr>
            ))}

            {paginatedOrders.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No orders match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Kontrol Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-11 px-4"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="mr-1 h-4 w-4" /> Previous
          </Button>
          <Button
            variant="outline"
            className="h-11 px-4"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Drawer Detail Order */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold">{selectedOrder.order_number}</h2>
                  <p className="text-sm text-muted-foreground">
                    {selectedOrder.table_number || 'Takeaway'} • Version {selectedOrder.version}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  onClick={() => setSelectedOrder(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/50 p-3">
                <span className="text-sm font-medium">Current Status</span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    STATUS_BADGE[selectedOrder.status]
                  }`}
                >
                  {selectedOrder.status}
                </span>
              </div>

                            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span>Created: {new Date(selectedOrder.created).toLocaleString('en-US')}</span>
              </div>

              <div className="mt-5 space-y-3">
                <h3 className="text-sm font-semibold uppercase text-muted-foreground">
                  Order Item List
                </h3>
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="rounded-lg border p-3">
                    <div className="font-bold">
                      {item.qty}x {item.name}
                    </div>
                    {item.note && (
                      <div className="mt-1 text-sm text-amber-600 dark:text-amber-400">
                        Note: {item.note}
                      </div>
                    )}
                  </div>
                ))}

                {selectedOrder.notes && (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <span className="font-semibold">General Notes: </span>
                    {selectedOrder.notes}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t pt-4">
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
                    setSelectedOrder(null);
                  }}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {PREV_STATUS[selectedOrder.status]!.label}
                </Button>
              )}

              <Button
                variant="outline"
                className="h-12 w-full text-base"
                onClick={() => setSelectedOrder(null)}
              >
                Close Details
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

