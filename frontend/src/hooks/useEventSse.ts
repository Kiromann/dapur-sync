import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { pb, IntegrationEventRecord } from '../lib/pb';

const MAX_BUFFER_SIZE = 200;

export function useEventSse() {
  const queryClient = useQueryClient();
  const processedIdsRef = useRef<Set<string>>(new Set());
  const [duplicateBlockedCount, setDuplicateBlockedCount] = useState(0);

  useEffect(() => {
    // Isi buffer awal dengan ID yang sudah ada di cache TanStack Query
    const existing = queryClient.getQueryData<IntegrationEventRecord[]>(['integration_events']) || [];
    existing.forEach((ev) => processedIdsRef.current.add(ev.event_id));

    let unsubscribeFn: (() => void) | undefined;

    pb.collection('integration_events')
      .subscribe<IntegrationEventRecord>('*', (e) => {
        if (e.action !== 'create') return;
        const incoming = e.record;

        // Deduplikasi berbasis event_id
        if (processedIdsRef.current.has(incoming.event_id)) {
          setDuplicateBlockedCount((c) => c + 1);
          return;
        }

        // Jaga ukuran ring buffer tetap ringan
        if (processedIdsRef.current.size >= MAX_BUFFER_SIZE) {
          const oldestId = processedIdsRef.current.values().next().value;
          if (oldestId) processedIdsRef.current.delete(oldestId);
        }
        processedIdsRef.current.add(incoming.event_id);

        // Sisipkan event baru ke urutan teratas cache React Query
        queryClient.setQueryData<IntegrationEventRecord[]>(['integration_events'], (old = []) => {
          if (old.some((item) => item.event_id === incoming.event_id)) return old;
          return [incoming, ...old];
        });
      })
      .then((unsub) => {
        unsubscribeFn = unsub;
      })
      .catch((err) => {
        console.error('[SSE] Gagal subscribe integration_events:', err);
      });

    return () => {
      if (unsubscribeFn) unsubscribeFn();
    };
  }, [queryClient]);

  return { duplicateBlockedCount };
}