import { describe, it, expect } from 'vitest';
import {
  mergeOrderCache,
  registerSseEventId,
  assertNoVersionConflict,
} from '../syncEngine';
import { OrderRecord } from '../pb';

const sampleOrder: OrderRecord = {
  id: 'ord_1',
  order_number: 'ORD-101',
  table_number: 'Table 01',
  items: [{ name: 'Nasi Goreng', qty: 1 }],
  status: 'Preparing',
  notes: '',
  version: 2,
  created: '2026-12-26T00:00:00Z',
  updated: '2026-12-26T00:01:00Z',
};

describe('DapurSync Core Sync Engine', () => {
  describe('mergeOrderCache (WebSocket Version Merge)', () => {
    it('should overwrite the cache when the incoming version is higher or equal', () => {
      const incoming = { ...sampleOrder, status: 'Ready' as const, version: 3 };
      const result = mergeOrderCache([sampleOrder], 'update', incoming);
      expect(result[0].status).toBe('Ready');
      expect(result[0].version).toBe(3);
    });

    it('should ignore stale payloads when the incoming version is lower', () => {
      const staleIncoming = { ...sampleOrder, status: 'Pending' as const, version: 1 };
      const result = mergeOrderCache([sampleOrder], 'update', staleIncoming);
      expect(result[0].status).toBe('Preparing');
      expect(result[0].version).toBe(2);
    });

    it('should add a new order if it is not already in the cache', () => {
      const newOrder = { ...sampleOrder, id: 'ord_2', order_number: 'ORD-102', version: 1 };
      const result = mergeOrderCache([sampleOrder], 'create', newOrder);
      expect(result).toHaveLength(2);
    });

    it('should remove an order from the cache when a delete action is received', () => {
      const result = mergeOrderCache([sampleOrder], 'delete', sampleOrder);
      expect(result).toHaveLength(0);
    });
  });

  describe('registerSseEventId (SSE Deduplication Ring Buffer)', () => {
    it('should accept new event IDs and block duplicate event IDs', () => {
      const buffer = new Set<string>();
      expect(registerSseEventId(buffer, 'evt_001')).toBe(true);
      expect(registerSseEventId(buffer, 'evt_001')).toBe(false);
      expect(buffer.size).toBe(1);
    });

    it('should remove the oldest event when maxSize is exceeded', () => {
      const buffer = new Set<string>();
      registerSseEventId(buffer, 'evt_1', 2);
      registerSseEventId(buffer, 'evt_2', 2);
      registerSseEventId(buffer, 'evt_3', 2);

      expect(buffer.has('evt_1')).toBe(false);
      expect(buffer.has('evt_2')).toBe(true);
      expect(buffer.has('evt_3')).toBe(true);
    });
  });

  describe('assertNoVersionConflict (Offline Conflict Guard)', () => {
    it('should not throw an error when the server version matches the local version', () => {
      expect(() => assertNoVersionConflict(2, 2, 'ORD-101')).not.toThrow();
    });

    it('should throw a VERSION_CONFLICT error when the server version is higher', () => {
      expect(() => assertNoVersionConflict(3, 2, 'ORD-101')).toThrow(/VERSION_CONFLICT/);
    });
  });
});
