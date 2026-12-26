import { useState } from 'react';
import { useIntegrationEvents } from '../../../hooks/useKdsData';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { AlertTriangle, RefreshCw, Webhook, Activity } from 'lucide-react';
import { useEventSse } from '../../../hooks/useEventSse';

const TYPE_FILTERS = ['ALL', 'STOCK_ALERT', 'ORDER_SYNC', 'WEBHOOK'] as const;
const LIMIT_OPTIONS = [
  { label: 'Last 3', value: 3 },
  { label: 'Last 5', value: 5 },
  { label: 'Last 10', value: 10 },
  { label: 'All Log', value: 0 },
] as const;

export default function EventFeedPage() {
  const { data: events = [], isLoading, isError, refetch } = useIntegrationEvents();
  const [filter, setFilter] = useState<(typeof TYPE_FILTERS)[number]>('ALL');
  const [limit, setLimit] = useState<number>(3); // Default tampilkan 5 log terakhir agar rapi

  const filteredEvents = events.filter(
    (ev) => filter === 'ALL' || ev.type === filter
  );

  // Terapkan pemotongan jumlah log sesuai tombol limit yang dipilih
  const displayedEvents = limit > 0 ? filteredEvents.slice(0, limit) : filteredEvents;

  const { duplicateBlockedCount } = useEventSse();

  if (isLoading) {
    return <div className="p-6 text-lg font-medium">Loading system event logs...</div>;
  }

  if (isError) {
    return (
      <div className="p-6 text-red-600">
        Failed to load integration_events from PocketBase.
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Event Feed</h1>
          <p className="max-w-[220px] md:max-w-prose text-[10px] md:text-sm text-muted-foreground">
            Stock alert, order synchronization, and webhook logs (SSE ready for Phase 3)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="h-11 px-3 text-xs">
            SSE Live • Duplicates Blocked: {duplicateBlockedCount}
          </Badge>
          <Button variant="outline" className="h-11 px-4" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh Log
          </Button>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Filter Tipe Event */}
        <div className="mb-5 flex flex-wrap gap-2">
          {TYPE_FILTERS.map((t) => (
            <Button
              key={t}
              variant={filter === t ? 'default' : 'outline'}
              className="h-11 px-4 font-semibold"
              onClick={() => setFilter(t)}
            >
              {t === 'ALL' ? 'All Events' : t}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Show:</span>
            {LIMIT_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                variant={limit === opt.value ? 'secondary' : 'outline'}
                className="h-11 px-3 !text-[10px] font-semibold"
                onClick={() => setLimit(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
        </div>
      </div>

      {/* Daftar Kronologis Event */}
      <div className="space-y-3">
        {displayedEvents.map((ev) => (
          <Card key={ev.id} className="overflow-hidden">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-muted p-2.5">
                  {ev.type === 'STOCK_ALERT' && (
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  )}
                  {ev.type === 'ORDER_SYNC' && (
                    <Activity className="h-5 w-5 text-blue-600" />
                  )}
                  {ev.type === 'WEBHOOK' && (
                    <Webhook className="h-5 w-5 text-emerald-600" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={ev.type === 'STOCK_ALERT' ? 'destructive' : 'secondary'}
                    >
                      {ev.type}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      ID: {ev.event_id}
                    </span>
                  </div>

                  <p className="mt-1.5 font-medium">{ev.message}</p>

                  {ev.payload && Object.keys(ev.payload).length > 0 && (
                    <pre className="mt-2 overflow-x-auto rounded bg-muted p-2 text-xs text-muted-foreground">
                      {JSON.stringify(ev.payload)}
                    </pre>
                  )}
                </div>
              </div>

              <span className="shrink-0 text-xs text-muted-foreground">
                {new Date(ev.created).toLocaleString('en-US')}
              </span>
            </CardContent>
          </Card>
        ))}

        {displayedEvents.length === 0 && (
          <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            No events have been recorded for this category.
          </div>
        )}
      </div>
    </div>
  );
}
