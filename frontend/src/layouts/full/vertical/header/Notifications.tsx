import { useState, useMemo } from "react";
import SimpleBar from "simplebar-react";
import "simplebar-react/dist/simplebar.min.css";
import { Bell, AlertTriangle, Activity, Webhook } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "src/components/ui/dropdown-menu";
import { Badge } from "src/components/ui/badge";
import { Button } from "src/components/ui/button";
import { cn } from "src/lib/utils";
import { Link } from "react-router";
import { useIntegrationEvents } from "src/hooks/useKdsData";
import { useEventSse } from "src/hooks/useEventSse";

const Notifications = ({ className }: { className?: string }) => {
  // Aktifkan listener SSE global agar lonceng menyala real-time di semua halaman
  useEventSse();
  const { data: events = [] } = useIntegrationEvents();

  const STORAGE_KEY = "dapursync_read_notifications";

  // Simpan daftar event_id yang sudah dibaca staf di sesi ini
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Helper untuk update state sekaligus simpan ke localStorage
  const saveReadIds = (nextSet: Set<string>) => {
    setReadIds(nextSet);
    // Simpan maksimal 100 ID terakhir agar localStorage tetap ringan
    const trimmed = Array.from(nextSet).slice(-100);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  };

  // Ambil hanya 5 notifikasi terakhir sebagai ringkasan cepat
  const latestFive = useMemo(() => events.slice(0, 5), [events]);

  const unreadCount = useMemo(
    () => latestFive.filter((ev) => !readIds.has(ev.event_id)).length,
    [latestFive, readIds]
  );

  const handleMarkAsRead = (eventId: string) => {
    const next = new Set(readIds);
    next.add(eventId);
    saveReadIds(next);
  };

  const handleMarkAllRead = () => {
    const next = new Set(readIds);
    latestFive.forEach((ev) => next.add(ev.event_id));
    saveReadIds(next);
  };

  return (
    <div className={cn("", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <div className="relative cursor-pointer">
            {unreadCount > 0 && (
              <>
                <span className="h-2.5 w-2.5 bg-destructive rounded-full absolute top-1 end-2 z-1 animate-ping" />
                <span className="h-2.5 w-2.5 bg-destructive rounded-full absolute top-1 end-2 z-1" />
              </>
            )}
            <div className="flex justify-center items-center hover:bg-primary/5 w-10 h-10 rounded-full">
              <Bell className="size-5" />
            </div>
          </div>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-screen sm:w-[360px] py-5 px-0"
        >
          <div className="flex items-center px-6 justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">Notifications</h3>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="px-2.5 text-xs">
                  {unreadCount} new
                </Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Mark as read
              </button>
            )}
          </div>

          <SimpleBar className="max-h-80 mt-3">
            <div className="flex flex-col">
              {latestFive.map((ev) => {
                const isRead = readIds.has(ev.event_id);
                const targetUrl =
                  ev.type === "STOCK_ALERT" ? "/menu-inventory" : "/live-board";

                return (
                  <Link
                    key={ev.id}
                    to={targetUrl}
                    onClick={() => handleMarkAsRead(ev.event_id)}
                    className={cn(
                      "px-6 py-3 flex justify-between items-start gap-3 hover:bg-muted/60 transition-colors",
                      !isRead && "bg-muted/30"
                    )}
                  >
                    <div className="h-10 w-10 shrink-0 rounded-full bg-muted flex justify-center items-center mt-0.5">
                      {ev.type === "STOCK_ALERT" && (
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                      )}
                      {ev.type === "ORDER_SYNC" && (
                        <Activity className="h-5 w-5 text-blue-600" />
                      )}
                      {ev.type === "WEBHOOK" && (
                        <Webhook className="h-5 w-5 text-emerald-600" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 text-start">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold tracking-wide text-muted-foreground">
                          {ev.type}
                        </span>
                        <span className="text-[11px] text-muted-foreground shrink-0">
                          {new Date(ev.created).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-0.5 text-sm line-clamp-2",
                          !isRead ? "font-semibold text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {ev.message}
                      </p>
                    </div>
                  </Link>
                );
              })}

              {latestFive.length === 0 && (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No new notifications.
                </div>
              )}
            </div>
          </SimpleBar>

          <div className="pt-4 px-6 border-t mt-2">
            <Button className="w-full h-11" render={<Link to="/event-feed" />}>
              View All Events
            </Button>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default Notifications;