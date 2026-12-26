# ADR 001: Hybrid Real-Time (WebSocket + SSE) & Offline-First Synchronization

## Status
Accepted (2026-12)

## Context
Kitchen Display System (KDS) and Point of Sale (POS) operations require instant order status updates (<100ms) in a kitchen Wi-Fi environment that is often unstable. The system also needs a one-way notification stream for low-stock alerts and third-party webhook logs.

## Decision
1. **WebSocket Relay (`ws`) for the Live Board:** Use a Node.js relay service that subscribes to PocketBase and broadcasts changes to the `orders` collection to all clients over WebSocket. Include disruption simulation endpoints (`/simulate/disconnect` and `/simulate/latency`) for automated testing.
2. **Server-Sent Events (SSE) for the System Event Feed:** Use PocketBase's built-in SSE for the `integration_events` collection, with a client-side `Set<event_id>` ring buffer to prevent duplicate logs after reconnects.
3. **Offline-First Queue via IndexedDB and TanStack Query:** Store the cache and paused mutations in IndexedDB (`idb-keyval`) and use a Service Worker (`vite-plugin-pwa`) so staff can continue processing orders offline and automatically replay mutations when back online.
4. **Optimistic Concurrency Control (`version`):** Each `orders` record has a `version` number that is validated before an offline mutation overwrites server data, preventing silent overwrites.

## Consequences
- **Positive:** Kitchen operations continue without downtime when Wi-Fi is disconnected; E2E tests can simulate network disruptions deterministically.
- **Trade-off:** Requires an additional `ws-relay` service alongside PocketBase and client-side version conflict resolution.
