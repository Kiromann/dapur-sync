# DapurSync — Real-Time & Offline-First KDS / POS

[![DapurSync CI](https://github.com/Kiromann/dapur-sync/actions/workflows/ci.yml/badge.svg)](https://github.com/Kiromann/dapur-sync/actions/workflows/ci.yml)

**DapurSync** is a **Kitchen Display System (KDS)** and **Point of Sale (POS)** simulator engineered for high-paced restaurant kitchen operations. It delivers sub-100ms real-time ticket synchronization via **WebSockets**, real-time stock alerts and webhook logs via **Server-Sent Events (SSE)**, and zero-downtime network resilience powered by **PWA & IndexedDB Offline Queues**.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend KDS & POS (React + Vite + PWA)"]
        UI["Live Board & POS UI\n(Touchscreen-First >=44px)"]
        TQ["TanStack Query\n(Optimistic UI & Paused Mutations)"]
        IDB[("IndexedDB\n(idb-keyval Persister)")]
        WSClient["WS Client\n(Auto-Reconnect & Version Merge)"]
        SSEClient["SSE Listener\n(Event Deduplication Buffer)"]
        
        UI <--> TQ
        TQ <--> IDB
        WSClient --> TQ
        SSEClient --> TQ
    end

    subgraph Backend ["Backend & Real-Time Relay"]
        PB[("PocketBase\n(REST API + SQLite + SSE)\nPort 8090")]
        Relay["Node.js WS Relay\n+ Network Chaos Simulator\nPort 8080"]
        
        PB -- "Realtime Subscribe (*)" --> Relay
    end

    TQ -- "REST CRUD + Version Guard" --> PB
    Relay -- "WebSocket Broadcast" --> WSClient
    PB -- "SSE integration_events" --> SSEClient
```

---

## Key Features & Architectural Decisions

1. **Live Kitchen Board (`/live-board`) & Optimistic UI:**
   * 4-column real-time ticket queue (**Pending → Preparing → Ready → Dispatched**) featuring touchscreen-friendly action targets (`≥44px`) and a slide-over **Order Detail Drawer** (with status recall/undo support).
   * Uses **Optimistic Updates** for instant UI feedback before server acknowledgment, backed by automatic rollback on failure.
2. **Real-Time WebSocket Relay & Auto-Reconnect:**
   * A lightweight Node.js service (`ws-relay`) subscribes to PocketBase changes and broadcasts order updates to all connected KDS displays.
   * Implements **Exponential Backoff** (`1s → 2s → 4s → max 15s`), handling for simulated disconnects (`Code 4001`), and **Version-Based Cache Merging** (`incoming.version >= current.version`) to prevent stale events from overwriting newer state.
3. **Offline-First Resilience & Version Conflict Guard:**
   * Powered by **Service Workers (`vite-plugin-pwa`)** and **IndexedDB (`idb-keyval`)** so kitchen staff can continue updating order statuses seamlessly during complete internet outages.
   * Displays a real-time **`Offline Mode • Pending Sync`** indicator and automatically replays paused mutations once connectivity is restored.
   * Enforces **Optimistic Concurrency Control (`version`)** before replaying offline mutations to prevent silent overwrites when another terminal has already updated the order.
4. **System Event Feed (`/event-feed`) & SSE Deduplication:**
   * Streams one-way **Stock Alerts**, **Order Syncs**, and third-party **Webhooks** via PocketBase SSE, protected by an in-memory `Set<event_id>` ring buffer to eliminate duplicate logs upon reconnection.
5. **Menu, Inventory & POS Simulator (`/menu-inventory`):**
   * Full CRUD operations for menu items and raw ingredient stock levels, paired with an interactive **POS / GrabFood / GoFood Order Simulator** that automatically deducts inventory and triggers low-stock alerts.

---

## Project Structure (Monorepo)

```text
dapur-sync/
├── frontend/               # React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, PWA
├── pocketbase/             # PocketBase binary, Dockerfile & database schema (menus, inventory, orders, integration_events)
├── ws-relay/               # Node.js WebSocket Relay service & network fault simulation endpoints
├── e2e/                    # Automated End-to-End tests using Playwright
├── docs/adr/               # Architecture Decision Records (ADR)
├── .github/workflows/      # GitHub Actions CI/CD pipeline
└── docker-compose.yml      # Full-stack container orchestration
```

---

## Getting Started

### Option 1: Using Docker Compose (Recommended)
Ensure Docker Desktop is running, then launch the entire stack with a single command from the repository root:

```bash
docker compose up --build
```
* **Frontend KDS & POS:** `http://localhost:5173`
* **PocketBase Admin UI:** `http://localhost:8090/_/`
* **WS Relay & Healthcheck:** `http://localhost:8080`

### Option 2: Running Locally (3 Terminals)
1. **PocketBase (Port 8090):**
   ```bash
   cd pocketbase && ./pocketbase serve
   ```
2. **Node.js WS Relay (Port 8080):**
   ```bash
   cd ws-relay && npm install && npm run dev
   ```
3. **Frontend React App (Port 5173):**
   ```bash
   cd frontend && npm install && npm run dev
   ```

---

## Automated Quality Assurance (QA)

This project features a two-tier automated test suite validating core synchronization logic and end-to-end network resilience:

1. **Unit Testing (Vitest):** Validates version-based WebSocket cache merging, SSE event deduplication ring buffers, and offline conflict guards.
   ```bash
   cd frontend && npm test
   ```
2. **End-to-End Testing (Playwright):** Automates critical resilience flows (*Offline → Status Mutation → Pending Sync Badge → Online → Auto-Sync*) and deterministic WebSocket disconnect recovery (`POST /simulate/disconnect`).
   ```bash
   npx playwright test
   ```

---

## Documentation & Demo Evidence
* **Architecture Decision Record:** Read the rationale behind the hybrid WebSocket + SSE transport strategy and offline conflict resolution in [docs/adr/001-realtime-and-offline-strategy.md](docs/adr/001-realtime-and-offline-strategy.md).
* **Split-Screen Demo (Offline-to-Sync):**
  *(Embed your split-screen GIF/screenshot here: Left = KDS Live Board with `Pending Sync` badge, Right = Chrome DevTools Network Offline & IndexedDB storage)*
