import { useState } from 'react';
import {
  useMenus,
  useInventory,
  useCreateMenu,
  useUpdateMenu,
  useDeleteMenu,
  useToggleMenuAvailability,
  useCreateInventory,
  useUpdateInventoryQty,
} from '../../../hooks/useKdsData';
import { MenuRecord } from '../../../lib/pb';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import {
  Plus,
  Minus,
  AlertTriangle,
  Utensils,
  Package,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';


export default function MenuInventoryPage() {
  const { data: menus = [], isLoading: loadingMenus } = useMenus();
  const { data: inventory = [], isLoading: loadingInv } = useInventory();

  const createMenu = useCreateMenu();
  const toggleMenu = useToggleMenuAvailability();
  const createInventory = useCreateInventory();
  const updateQty = useUpdateInventoryQty();

  // State Modal Tambah Menu
  const [openMenuModal, setOpenMenuModal] = useState(false);
  const [menuName, setMenuName] = useState('');
  const [menuCategory, setMenuCategory] = useState<'Food' | 'Drink' | 'Dessert'>('Food');
  const [menuPrice, setMenuPrice] = useState('');
  const [menuInvId, setMenuInvId] = useState('');

  // State Modal Tambah Stok
  const [openInvModal, setOpenInvModal] = useState(false);
  const [itemName, setItemName] = useState('');
  const [stockQty, setStockQty] = useState('10');
  const [minThreshold, setMinThreshold] = useState('5');
  const [unit, setUnit] = useState('portion');

  // State Modal Ubah dan Hapus Menu
  const updateMenu = useUpdateMenu();
  const deleteMenu = useDeleteMenu();
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);

  const openAddMenuModal = () => {
    setEditingMenuId(null);
    setMenuName('');
    setMenuCategory('Food');
    setMenuPrice('');
    setMenuInvId('');
    setOpenMenuModal(true);
  };

  const openEditMenuModal = (menu: MenuRecord) => {
    setEditingMenuId(menu.id);
    setMenuName(menu.name);
    setMenuCategory(menu.category);
    setMenuPrice(String(menu.price));
    setMenuInvId(menu.inventory_id || '');
    setOpenMenuModal(true);
  };

  const handleDeleteMenu = (menu: MenuRecord) => {
    if (!window.confirm(`Hapus menu "${menu.name}"?`)) return;
    deleteMenu.mutate(menu.id);
  };

  const handleSaveMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuName.trim() || !menuPrice) return;
    const payload = {
      name: menuName.trim(),
      category: menuCategory,
      price: Number(menuPrice),
      inventory_id: menuInvId || '',
    };

    if (editingMenuId) {
      updateMenu.mutate(
        { id: editingMenuId, data: payload },
        { onSuccess: () => { setEditingMenuId(null); setOpenMenuModal(false); } }
      );
    } else {
      createMenu.mutate(
        { ...payload, is_available: true },
        { onSuccess: () => setOpenMenuModal(false) }
      );
    }
  };


  const handleAddInventory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    createInventory.mutate(
      {
        item_name: itemName.trim(),
        stock_qty: Number(stockQty) || 0,
        min_threshold: Number(minThreshold) || 5,
        unit: unit.trim() || 'pcs',
      },
      {
        onSuccess: () => {
          setItemName('');
          setStockQty('10');
          setMinThreshold('5');
          setUnit('portion');
          setOpenInvModal(false);
        },
      }
    );
  };

  if (loadingMenus || loadingInv) {
    return <div className="p-6 text-lg font-medium">Loading menu & inventory data...</div>;
  }

  return (
    <div className="p-4 md:p-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Menu &amp; Inventory</h1>
          <p className="text-[10px] md:text-sm text-muted-foreground">
            Manage kitchen menu availability and ingredient stock levels
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11 px-4 font-semibold" onClick={openAddMenuModal}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Menu
          </Button>
          <Button
            variant="outline"
            className="h-11 px-4 font-semibold"
            onClick={() => setOpenInvModal(true)}
          >
            <Plus className="mr-1.5 h-4 w-4" /> Add Ingredient
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:h-[calc(100vh-215px)] min-h-0">
        {/* KOLOM KIRI: DAFTAR MENU */}
        <Card className="flex flex-col h-[450px] xl:h-full min-h-0 overflow-hidden !rounded-xl !border !border-border !bg-muted/30 p-3">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Utensils className="h-5 w-5" /> Menu List ({menus.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 overflow-y-auto divide-y divide-border pt-2">
            {menus.map((menu) => {
              const linkedInv = inventory.find((i) => i.id === menu.inventory_id);
              return (
                <div
                  key={menu.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{menu.name}</span>
                      <Badge variant="secondary">{menu.category}</Badge>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      Rp {menu.price.toLocaleString('en-US')}
                      {linkedInv && (
                        <span className="ml-2 text-xs">
                          • Ingredient: {linkedInv.item_name} ({linkedInv.stock_qty} {linkedInv.unit})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant={menu.is_available ? 'default' : 'destructive'}
                      className="h-11 min-w-[130px] font-semibold"
                      onClick={() =>
                        toggleMenu.mutate({
                          id: menu.id,
                          is_available: !menu.is_available,
                        })
                      }
                    >
                      {menu.is_available ? 'Available' : 'Sold Out'}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 w-11"
                      onClick={() => openEditMenuModal(menu)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 w-11 text-destructive"
                      onClick={() => handleDeleteMenu(menu)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}

            {menus.length === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No menu data yet. Click "+ Add Menu" to add one.
              </div>
            )}
          </CardContent>
        </Card>

        {/* KOLOM KANAN: STOK BAHAN BAKU */}
        <Card className="flex flex-col h-[450px] xl:h-full min-h-0 overflow-hidden !rounded-xl !border !border-border !bg-muted/30 p-3">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-5 w-5" /> Ingredient Inventory ({inventory.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 overflow-y-auto divide-y divide-border pt-2">
            {inventory.map((inv) => {
              const isLow = inv.stock_qty <= inv.min_threshold;
              return (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{inv.item_name}</span>
                      {isLow && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Low Stock
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Low-stock threshold: {inv.min_threshold} {inv.unit}
                    </p>
                  </div>

                  <div className="flex w-full items-center justify-center gap-2 sm:w-auto sm:justify-end">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 w-11"
                      disabled={inv.stock_qty <= 0}
                      onClick={() =>
                        updateQty.mutate({
                          id: inv.id,
                          stock_qty: inv.stock_qty - 1,
                        })
                      }
                    >
                      <Minus className="h-4 w-4" />
                    </Button>

                    <div className="min-w-[85px] text-center font-bold">
                      {inv.stock_qty}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        {inv.unit}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 w-11"
                      onClick={() =>
                        updateQty.mutate({
                          id: inv.id,
                          stock_qty: inv.stock_qty + 1,
                        })
                      }
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}

            {inventory.length === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No inventory data yet. Click "+ Add Ingredient" to add one.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* MODAL TAMBAH MENU */}
      {openMenuModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpenMenuModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold">Add New Menu</h2>
              <Button variant="ghost" size="icon" onClick={() => setOpenMenuModal(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <form onSubmit={handleSaveMenu} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Menu Name *</label>
                                <Input
                  required
                  placeholder="Example: Javanese Fried Noodles"
                  value={menuName}
                  onChange={(e) => setMenuName(e.target.value)}
                  className="h-11"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Category *</label>
                <select
                  value={menuCategory}
                  onChange={(e) =>
                    setMenuCategory(e.target.value as 'Food' | 'Drink' | 'Dessert')
                  }
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Food">Food</option>
                  <option value="Drink">Drink</option>
                  <option value="Dessert">Dessert</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Price (Rp) *</label>
                <Input
                  required
                  type="number"
                  min="0"
                  placeholder="25000"
                  value={menuPrice}
                  onChange={(e) => setMenuPrice(e.target.value)}
                  className="h-11"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Linked Ingredient (Optional)
                </label>
                <select
                  value={menuInvId}
                  onChange={(e) => setMenuInvId(e.target.value)}
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">-- Not linked to inventory --</option>
                  {inventory.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.item_name} (Remaining: {inv.stock_qty} {inv.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setOpenMenuModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-11"
                  disabled={createMenu.isPending}
                >
                  {createMenu.isPending ? 'Saving...' : 'Save Menu'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH BAHAN BAKU */}
      {openInvModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpenInvModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold">Add Ingredient</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenInvModal(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <form onSubmit={handleAddInventory} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Ingredient Name *</label>
                <Input
                  required
                  placeholder="Example: Sliced Beef"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Initial Stock *</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="h-11"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Min. Alert</label>
                  <Input
                    type="number"
                    min="0"
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    className="h-11"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Unit *</label>
                  <Input
                    required
                    placeholder="portion / pcs"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="h-11"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setOpenInvModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-11"
                  disabled={createInventory.isPending}
                >
                  {createInventory.isPending ? 'Saving...' : 'Save Inventory'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
