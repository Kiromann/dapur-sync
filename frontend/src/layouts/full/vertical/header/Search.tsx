import { useState, useMemo, useRef, useEffect } from "react";
import {
  Search as SearchIcon,
  LayoutGrid,
  ClipboardList,
  Utensils,
  Package,
  ArrowUpRight,
} from "lucide-react";
import SimpleBar from "simplebar-react";
import { Link } from "react-router";
import SidebarContent from "../../vertical/sidebar/sidebaritems";
import { Input } from "src/components/ui/input";
import { Badge } from "src/components/ui/badge";
import { useOrders, useMenus, useInventory } from "src/hooks/useKdsData";

interface GlobalSearchResult {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  category: "Page" | "Order" | "Menu" | "Ingredient";
  badgeText?: string;
}

function Search() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Ambil data live dari cache TanStack Query (tidak membebani jaringan)
  const { data: orders = [] } = useOrders();
  const { data: menus = [] } = useMenus();
  const { data: inventory = [] } = useInventory();

  // Tutup dropdown saat klik di luar area search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const results = useMemo<GlobalSearchResult[]>(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    const matched: GlobalSearchResult[] = [];

    // 1. Cari Halaman / Navigasi
    SidebarContent.forEach((group) => {
      group.items?.forEach((item) => {
        if (item.name && item.url && item.name.toLowerCase().includes(q)) {
          matched.push({
            id: `page-${item.url}`,
            title: item.name,
            subtitle: `Go to ${item.url}`,
            url: item.url,
            category: "Page",
          });
        }
      });
    });

    // 2. Cari Pesanan (Orders)
    orders.forEach((order) => {
      const itemsSummary = order.items?.map((i) => `${i.qty}x ${i.name}`).join(", ") || "";
      if (
        order.order_number.toLowerCase().includes(q) ||
        (order.table_number && order.table_number.toLowerCase().includes(q)) ||
        itemsSummary.toLowerCase().includes(q)
      ) {
        matched.push({
          id: `order-${order.id}`,
          title: `${order.order_number} (${order.table_number || "Takeaway"})`,
          subtitle: itemsSummary || "Order details",
          url: order.status === "Dispatched" ? "/orders" : "/live-board",
          category: "Order",
          badgeText: order.status,
        });
      }
    });

    // 3. Cari Menu
    menus.forEach((menu) => {
      if (
        menu.name.toLowerCase().includes(q) ||
        menu.category.toLowerCase().includes(q)
      ) {
        matched.push({
          id: `menu-${menu.id}`,
          title: menu.name,
          subtitle: `${menu.category} • Rp ${menu.price.toLocaleString("id-ID")}`,
          url: "/menu-inventory",
          category: "Menu",
          badgeText: menu.is_available ? "Available" : "Sold Out",
        });
      }
    });

    // 4. Cari Bahan Baku (Inventory)
    inventory.forEach((inv) => {
      if (inv.item_name.toLowerCase().includes(q)) {
        matched.push({
          id: `inv-${inv.id}`,
          title: inv.item_name,
          subtitle: `Remaining stock: ${inv.stock_qty} ${inv.unit} (Min: ${inv.min_threshold})`,
          url: "/menu-inventory",
          category: "Ingredient",
          badgeText: inv.stock_qty <= inv.min_threshold ? "Low Stock" : "In Stock",
        });
      }
    });

    return matched.slice(0, 15); // Batasi maksimal 15 hasil teratas
  }, [query, orders, menus, inventory]);

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <div className="relative flex items-center">
        <SearchIcon
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          placeholder="Search orders, menus, inventory..."
          className="h-10 rounded-lg pl-10! pr-4 text-sm"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
        />
      </div>

      {isOpen && query.trim().length > 0 && (
        <div className="absolute start-0 top-12 z-50 w-full min-w-[300px] rounded-xl border border-border bg-card shadow-lg">
          <SimpleBar className="max-h-80 p-2">
            {results.length > 0 ? (
              results.map((item) => (
                <Link
                  key={item.id}
                  to={item.url}
                  onClick={() => {
                    setQuery("");
                    setIsOpen(false);
                  }}
                  className="mb-1 flex items-center justify-between gap-2 rounded-lg p-2.5 text-sm transition-colors last:mb-0 hover:bg-muted"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="shrink-0 rounded-md bg-muted p-2 text-foreground">
                      {item.category === "Page" && <LayoutGrid size={16} />}
                      {item.category === "Order" && <ClipboardList size={16} />}
                      {item.category === "Menu" && <Utensils size={16} />}
                      {item.category === "Ingredient" && <Package size={16} />}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{item.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.badgeText && (
                      <Badge variant="secondary" className="text-[10px]">
                        {item.badgeText}
                      </Badge>
                    )}
                    <ArrowUpRight size={14} className="text-muted-foreground" />
                  </div>
                </Link>
              ))
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No results found for &quot;{query}&quot;
              </div>
            )}
          </SimpleBar>
        </div>
      )}
    </div>
  );
}

export default Search;