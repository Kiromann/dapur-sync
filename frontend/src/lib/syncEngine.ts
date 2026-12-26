import { OrderRecord } from './pb';

/**
 * 1. Version-based cache merging untuk WebSocket ORDER_UPDATED
 * Mencegah pesan lama menimpa optimistic update atau state yang lebih baru.
 */
export function mergeOrderCache(
  currentOrders: OrderRecord[],
  action: 'create' | 'update' | 'delete',
  incoming: OrderRecord
): OrderRecord[] {
  if (action === 'delete') {
    return currentOrders.filter((o) => o.id !== incoming.id);
  }

  const exists = currentOrders.some((o) => o.id === incoming.id);
  if (!exists) {
    return [...currentOrders, incoming];
  }

  return currentOrders.map((o) => {
    if (o.id !== incoming.id) return o;
    return (incoming.version ?? 1) >= (o.version ?? 1) ? incoming : o;
  });
}

/**
 * 2. Event Deduplication Ring Buffer untuk SSE integration_events
 * Mengembalikan true jika event baru (boleh diproses), false jika duplikat.
 */
export function registerSseEventId(
  buffer: Set<string>,
  eventId: string,
  maxSize = 200
): boolean {
  if (buffer.has(eventId)) {
    return false; // Duplikat diblokir
  }

  if (buffer.size >= maxSize) {
    const oldestId = buffer.values().next().value;
    if (oldestId !== undefined) {
      buffer.delete(oldestId);
    }
  }

  buffer.add(eventId);
  return true;
}

/**
 * 3. Optimistic Concurrency Control (Conflict Guard)
 * Memvalidasi apakah mutasi lokal boleh menimpa data di server.
 */
export function assertNoVersionConflict(
  serverVersion: number,
  expectedVersion: number,
  orderNumber: string
): void {
  if ((serverVersion ?? 1) > expectedVersion) {
    throw new Error(
      `VERSION_CONFLICT: Order ${orderNumber} has already been updated to v${serverVersion} by another device.`
    );
  }
}
