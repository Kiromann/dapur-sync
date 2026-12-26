import { useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { OrderRecord } from '../lib/pb';

export type WsStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'SIMULATED_DROP';

export function useOrderWebSocket() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<WsStatus>('CONNECTING');
  const [retryCount, setRetryCount] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const retryTimeoutRef = useRef<number | null>(null);
  const attemptRef = useRef(0);

  const connect = useCallback(() => {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';
    if (attemptRef.current === 0) {
      setStatus('CONNECTING');
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      attemptRef.current = 0;
      setRetryCount(0);
      setStatus('CONNECTED');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ORDER_UPDATED' && data.record) {
          const incoming: OrderRecord = data.record;

          // Merge cerdas berdasarkan version agar tidak bentrok dengan optimistic update in-flight
          queryClient.setQueryData<OrderRecord[]>(['orders'], (old = []) => {
            if (data.action === 'delete') {
              return old.filter((o) => o.id !== incoming.id);
            }
            const exists = old.some((o) => o.id === incoming.id);
            if (!exists) {
              return [...old, incoming];
            }
            return old.map((o) => {
              if (o.id !== incoming.id) return o;
              // Hanya timpa cache jika versi dari server >= versi di layar saat ini
              return (incoming.version ?? 1) >= (o.version ?? 1) ? incoming : o;
            });
          });
        }
      } catch (err) {
        console.error('[WS] Failed to parse payload:', err);
      }
    };

    ws.onclose = (event) => {
      if (event.code === 4001) {
        setStatus('SIMULATED_DROP');
      } else {
        setStatus('DISCONNECTED');
      }

      // Exponential backoff: 1s, 2s, 4s, 8s, max 15s
      const delay = Math.min(1000 * Math.pow(2, attemptRef.current), 15000);
      attemptRef.current += 1;
      setRetryCount(attemptRef.current);

      retryTimeoutRef.current = window.setTimeout(() => {
        connect();
      }, delay);
    };

    ws.onerror = () => {
      
    };
  }, [queryClient]);

  useEffect(() => {
    connect();
    return () => {
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null; // cegah reconnect saat unmount
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { status, retryCount, reconnectNow: connect };
}
