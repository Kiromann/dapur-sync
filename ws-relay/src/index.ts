import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import PocketBase from 'pocketbase';
import { EventSource } from 'eventsource';

// Polyfill EventSource untuk PocketBase SDK di Node.js
(global as any).EventSource = EventSource;

const PB_URL = process.env.PB_URL || 'http://127.0.0.1:8090';
const PORT = Number(process.env.PORT) || 8080;

const pb = new PocketBase(PB_URL);
let simulatedLatencyMs = 0;

// 1. HTTP Server untuk Healthcheck & Endpoint Simulasi QA
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // Simulasi Putus Koneksi Paksa (untuk tes auto-reconnect)
  if (req.method === 'POST' && req.url === '/simulate/disconnect') {
    let count = 0;
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.close(4001, 'Simulated network drop');
        count++;
      }
    });
    res.writeHead(200);
    return res.end(JSON.stringify({ status: 'ok', disconnectedClients: count }));
  }

  // Simulasi Delay/Latency (misal: POST /simulate/latency?ms=2000)
  if (req.method === 'POST' && req.url?.startsWith('/simulate/latency')) {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    simulatedLatencyMs = Number(urlObj.searchParams.get('ms')) || 0;
    res.writeHead(200);
    return res.end(JSON.stringify({ status: 'ok', simulatedLatencyMs }));
  }

  res.writeHead(200);
  res.end(JSON.stringify({ status: 'WS Relay Running', clients: wss.clients.size, simulatedLatencyMs }));
});

// 2. WebSocket Server
const wss = new WebSocketServer({ server });

function broadcast(data: unknown) {
  const payload = JSON.stringify(data);
  setTimeout(() => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }, simulatedLatencyMs);
}

wss.on('connection', (ws) => {
  console.log('[WS] Klien KDS terhubung. Total:', wss.clients.size);
  ws.send(JSON.stringify({ type: 'CONNECTED', timestamp: new Date().toISOString() }));

  ws.on('close', () => {
    console.log('[WS] Klien KDS terputus. Sisa:', wss.clients.size);
  });
});

// 3. Subscribe Perubahan Koleksi 'orders' dari PocketBase -> Relay ke WS
async function startRelay() {
  try {
    await pb.collection('orders').subscribe('*', (e) => {
      console.log(`[PB -> WS] Action: ${e.action} | Order: ${e.record.order_number} (${e.record.status})`);
      broadcast({
        type: 'ORDER_UPDATED',
        action: e.action, // 'create' | 'update' | 'delete'
        record: e.record,
        timestamp: new Date().toISOString(),
      });
    });
    console.log(`[PB] Berhasil subscribe ke koleksi 'orders' di ${PB_URL}`);
  } catch (err) {
    console.error('[PB] Gagal subscribe, mencoba ulang dalam 3 detik...', err);
    setTimeout(startRelay, 3000);
  }
}

server.listen(PORT, () => {
  console.log(`[Server] WS Relay & Simulasi berjalan di http://localhost:${PORT}`);
  startRelay();
});