# Vybe Cabs - Real-Time Driver Allocation System

This is a backend service for a ride-hailing platform built with NestJS, PostgreSQL, and Redis. It handles real-time proximity-based driver discovery, concurrent ride acceptance, and timeouts.

## Core Features
1. **Geo-Based Driver Search:** Uses Redis GEO commands (`GEOADD`, `GEORADIUS`) to store driver locations and efficiently query nearby drivers.
2. **Concurrency Control:** Utilizes atomic **Redis Lua Scripts** to ensure that when multiple drivers accept a ride at the exact same millisecond, only the first one succeeds, preventing race conditions.
3. **State Management:** Manages ride lifecycle states (`REQUESTED`, `SEARCHING`, `ASSIGNED`, `TIMEOUT`) in both PostgreSQL and Redis.
4. **Timeout Logic:** Integrates **BullMQ** to process delayed jobs. If no driver accepts a ride within 30 seconds, the state transitions to `TIMEOUT`.

## Prerequisites
- Docker and Docker Compose
- Node.js (v18+)

## Setup Instructions

1. **Start Infrastructure (PostgreSQL & Redis):**
   ```bash
   docker compose up -d
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Start the Application:**
   ```bash
   npm run start:dev
   ```

## Concurrency Simulation

A Node.js script is provided to simulate a high-concurrency scenario where 10 drivers attempt to accept the same ride at the exact same time.

1. Ensure the NestJS server is running.
2. Run the simulation script:
   ```bash
   node simulate-concurrency.js
   ```

**Expected Output:**
You will see that exactly 1 request succeeds while the other 9 requests fail, proving that the Lua script prevents race conditions.

## Architectural Decisions

- **Redis as Primary State Engine for Rides:** To handle high concurrency, the "hot state" of a ride is maintained in a Redis Hash. Read/Write operations are extremely fast.
- **Lua Scripting over Distributed Locks:** Instead of using Redlock (which has network overhead and complexity), a Lua script guarantees atomicity directly within Redis. The script checks if the ride is still `SEARCHING` and updates it to `ASSIGNED` in a single uninterrupted operation.
- **BullMQ for Timeouts:** BullMQ provides robust, Redis-backed job queues which are perfect for scheduling the 30-second timeout check without keeping the thread blocked.
