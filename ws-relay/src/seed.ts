import PocketBase from 'pocketbase';

const pb = new PocketBase(process.env.PB_URL || 'http://127.0.0.1:8090');

async function seed() {
  console.log('Memulai pengisian seed data ke PocketBase...');

  // 1. Seed Inventory
  const invBeras = await pb.collection('inventory').create({
    item_name: 'Beras & Bumbu Nasi Goreng',
    stock_qty: 25,
    min_threshold: 5,
    unit: 'porsi',
  });

  const invAyam = await pb.collection('inventory').create({
    item_name: 'Ayam Fillet Dada',
    stock_qty: 4, // sengaja di bawah threshold untuk contoh stock alert
    min_threshold: 5,
    unit: 'potong',
  });

  const invTeh = await pb.collection('inventory').create({
    item_name: 'Daun Teh & Gula Cair',
    stock_qty: 40,
    min_threshold: 10,
    unit: 'gelas',
  });

  // 2. Seed Menus (terhubung ke inventory_id)
  const menuNasgor = await pb.collection('menus').create({
    name: 'Nasi Goreng Spesial',
    category: 'Food',
    price: 28000,
    is_available: true,
    inventory_id: invBeras.id,
  });

  const menuAyam = await pb.collection('menus').create({
    name: 'Ayam Geprek Sambal Matah',
    category: 'Food',
    price: 32000,
    is_available: true,
    inventory_id: invAyam.id,
  });

  const menuTeh = await pb.collection('menus').create({
    name: 'Es Teh Manis',
    category: 'Drink',
    price: 8000,
    is_available: true,
    inventory_id: invTeh.id,
  });

  // 3. Seed Orders (untuk Live Board KDS)
  await pb.collection('orders').create({
    order_number: 'ORD-101',
    table_number: 'Meja 04',
    status: 'Pending',
    notes: 'Jangan pakai daun bawang',
    version: 1,
    items: [
      { menu_id: menuNasgor.id, name: menuNasgor.name, qty: 2, note: 'Pedas sedang' },
      { menu_id: menuTeh.id, name: menuTeh.name, qty: 2, note: 'Es batu terpisah' },
    ],
  });

  await pb.collection('orders').create({
    order_number: 'ORD-102',
    table_number: 'Meja 07',
    status: 'Preparing',
    notes: '',
    version: 1,
    items: [
      { menu_id: menuAyam.id, name: menuAyam.name, qty: 1, note: 'Sambal pisah' },
    ],
  });

  // 4. Seed Integration Events (untuk Event Feed SSE)
  await pb.collection('integration_events').create({
    event_id: 'evt_init_stock_001',
    type: 'STOCK_ALERT',
    message: 'Stok Ayam Fillet Dada menipis (sisa 4 potong, batas minimal 5)',
    payload: { inventory_id: invAyam.id, current_qty: 4, min_threshold: 5 },
  });

  console.log('Seed data berhasil dibuat!');
}

seed().catch((err) => {
  console.error('Gagal melakukan seed:', err);
});