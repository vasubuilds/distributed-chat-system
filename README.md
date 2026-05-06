# Real-Time Chat System

WebSocket-based chat with rooms, presence tracking, message persistence, and multi-instance horizontal scaling via Redis Pub/Sub.

## Architecture

```
Clients (WS)
    │
    ├── Instance A ──┐
    ├── Instance B ──┼──► Redis Pub/Sub ──► fan-out to all instances
    └── Instance C ──┘
              │
         PostgreSQL (message persistence)
```

### Key Design Decisions
| Concern | Choice | Why |
|---|---|---|
| Transport | `ws` (native WebSocket) | Minimal overhead vs Socket.IO, full control |
| Cross-instance messaging | Redis Pub/Sub | Decouples delivery from originating instance |
| Presence | Redis HSET + TTL | Auto-expires if server crashes; no stale online indicators |
| Message history | Cursor pagination | Supports infinite scroll without OFFSET degradation |
| Auth over WS | JWT query param on upgrade | Stateless; verified once at connection time |
| Dead connection detection | Ping/Pong heartbeat (30s) | OS-level TCP keepalive isn't reliable across proxies |
| DB Index | composite `(room_id, created_at DESC)` | Optimizes the history fetch query |

## Quick Start

```bash
cp .env.example .env
docker compose up -d
node migrations/migrate.js
```

Connect at `ws://localhost:4000/ws?token=<jwt>`

## WebSocket Protocol

All frames are JSON.

### Client → Server
```json
{ "type": "join",    "roomId": "..." }
{ "type": "leave",   "roomId": "..." }
{ "type": "message", "roomId": "...", "content": "Hello!" }
{ "type": "typing",  "roomId": "..." }
{ "type": "history", "roomId": "...", "limit": 50, "before": "<msgId>" }
{ "type": "presence","roomId": "..." }
```

### Server → Client
```json
{ "type": "connected",     "userId": "...", "username": "..." }
{ "type": "joined",        "roomId": "...", "history": [...] }
{ "type": "message",       "id": "...", "content": "...", "username": "...", "created_at": "..." }
{ "type": "typing",        "username": "...", "roomId": "..." }
{ "type": "presence",      "event": "joined|left|online|offline", "userId": "...", "username": "..." }
{ "type": "presence_list", "roomId": "...", "online": [...] }
{ "type": "history",       "messages": [...] }
{ "type": "error",         "message": "..." }
```

## REST API
```
POST /api/auth/register   { email, password }
POST /api/auth/login      { email, password }  → { token }

GET  /api/rooms            list public rooms
POST /api/rooms            { name, isPrivate }
GET  /api/rooms/:id
```

## Scaling
```bash
docker compose up --scale chat-api=3
```
All instances subscribe to the same Redis channels. A message published by Instance A is received by all instances, which fan it out to their local WebSocket connections.
