# Real-Time Chat System

> WebSocket-based distributed chat system with Redis Pub/Sub, presence tracking, message persistence, and horizontal scaling.

A scalable backend system for real-time messaging with support for rooms, online presence, typing indicators, infinite scroll history, and multi-instance fan-out.

---

## Highlights

* Real-time communication using native WebSockets
* Redis Pub/Sub fan-out across multiple server instances
* Presence tracking using Redis TTL auto-expiry
* PostgreSQL message persistence
* Cursor-based pagination for scalable chat history
* JWT authentication over WebSocket upgrade
* Dockerized deployment with horizontal scaling

---

## Architecture

```text
Clients (WebSocket)
        │
 ┌──────┼──────┐
 │      │      │
 ▼      ▼      ▼

Instance A   Instance B   Instance C
      │          │          │
      └──── Redis Pub/Sub ────┘
                    │
                    ▼
        Fan-out to local WS connections
                    │
                    ▼
          PostgreSQL Persistence
```

---

## Key Design Decisions

| Concern                   | Choice                                 | Why                                            |
| ------------------------- | -------------------------------------- | ---------------------------------------------- |
| Transport                 | Native WebSockets (`ws`)               | Lower overhead and more control than Socket.IO |
| Cross-instance messaging  | Redis Pub/Sub                          | Decouples delivery from originating instance   |
| Presence                  | Redis HSET + TTL                       | Automatically removes stale online state       |
| Message history           | Cursor pagination                      | Avoids OFFSET performance degradation          |
| Authentication            | JWT during WS upgrade                  | Stateless authentication                       |
| Dead connection detection | Ping/Pong heartbeat                    | Reliable across proxies/load balancers         |
| Database indexing         | Composite `(room_id, created_at DESC)` | Fast history retrieval                         |

---

## Quick Start

```bash
cp .env.example .env
docker compose up -d
node migrations/migrate.js
```

Connect WebSocket client:

```bash
ws://localhost:4000/ws?token=<jwt>
```

---

## WebSocket Protocol

All frames are JSON.

### Client → Server

```json
{ "type": "join", "roomId": "..." }

{ "type": "leave", "roomId": "..." }

{ "type": "message", "roomId": "...", "content": "Hello!" }

{ "type": "typing", "roomId": "..." }

{ "type": "history", "roomId": "...", "limit": 50, "before": "<msgId>" }

{ "type": "presence", "roomId": "..." }
```

---

### Server → Client

```json
{ "type": "connected", "userId": "...", "username": "..." }

{ "type": "joined", "roomId": "...", "history": [...] }

{ "type": "message", "id": "...", "content": "...", "username": "...", "created_at": "..." }

{ "type": "typing", "username": "...", "roomId": "..." }

{ "type": "presence", "event": "joined|left|online|offline", "userId": "...", "username": "..." }

{ "type": "presence_list", "roomId": "...", "online": [...] }

{ "type": "history", "messages": [...] }

{ "type": "error", "message": "..." }
```

---

## REST API

### Authentication

```http
POST /api/auth/register
POST /api/auth/login
```

---

### Rooms

```http
GET  /api/rooms
POST /api/rooms
GET  /api/rooms/:id
```

---

## Scaling

```bash
docker compose up --scale chat-api=3
```

All instances subscribe to shared Redis channels.

A message published by one instance is received by all instances, which then fan it out to their local WebSocket connections.

---

## Performance

* Supports horizontal scaling with Redis Pub/Sub
* Efficient room connection management
* Cursor pagination reduces database load
* Presence auto-expiry prevents stale online users

---

## Tech Stack

* Node.js
* Express.js
* WebSockets (`ws`)
* Redis
* PostgreSQL
* Docker
* Winston Logger
