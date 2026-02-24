# LikeShop Livestream — Go Microservice with LiveKit

> Created: 2026-02-23 | Architecture & Implementation Plan

---

## 1. Overview

A standalone **Go microservice** (`likeshop-live`) that enables merchants to livestream and sell products. It integrates with [LiveKit](https://livekit.io) for real-time video/audio and reuses the existing LikeShop PHP authentication system.

### Actors

| Actor | Description | Platform |
|---|---|---|
| **Merchant (Host)** | Shop admin who creates & hosts livestreams | Web panel (`shop`), Mobile H5 (`shopapi`) |
| **Customer (Viewer)** | End user who watches, comments, and buys products | Mobile app / H5 |

### Core Features

- Merchant creates/manages livestream rooms
- Merchant goes live (camera + mic via LiveKit)
- Customers view the livestream in real-time
- Real-time comments/chat in the livestream
- Product showcase during livestream (pin/highlight products)

---

## 2. Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                           CLIENTS                                    │
│                                                                      │
│   ┌─────────────┐   ┌─────────────────┐   ┌─────────────────────┐   │
│   │  Shop Web   │   │  Shop Mobile H5 │   │  Customer App / H5  │   │
│   │  (Merchant) │   │  (Merchant)     │   │  (Viewer)           │   │
│   └──────┬──────┘   └───────┬─────────┘   └──────────┬──────────┘   │
│          │                  │                         │              │
└──────────┼──────────────────┼─────────────────────────┼──────────────┘
           │                  │                         │
           ▼                  ▼                         ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     NGINX / API GATEWAY                              │
│                                                                      │
│   /shop/*       → PHP Server (existing)                             │
│   /shopapi/*    → PHP Server (existing)                             │
│   /api/*        → PHP Server (existing)                             │
│   /live/*       → Go Livestream Service  ← NEW                     │
│                                                                      │
└───────────┬──────────────────────────────────────────┬───────────────┘
            │                                          │
            ▼                                          ▼
┌─────────────────────┐              ┌─────────────────────────────────┐
│   PHP Server        │              │   Go Livestream Service         │
│   (LikeShop)        │              │   (likeshop-live)               │
│                     │              │                                 │
│   - Auth system     │  ◄──────────►│   - Room CRUD                  │
│   - Shop admin DB   │  Shared DB   │   - LiveKit token generation   │
│   - Products DB     │              │   - Real-time comments (WS)    │
│   - Orders          │              │   - Product pinning            │
│                     │              │   - Auth middleware             │
└─────────────────────┘              └──────────┬──────────────────────┘
                                                │
                                                ▼
                                     ┌─────────────────────┐
                                     │   LiveKit Server     │
                                     │   (Cloud or Self-    │
                                     │    hosted)           │
                                     │                      │
                                     │   - WebRTC SFU       │
                                     │   - Media routing    │
                                     │   - Recording        │
                                     └─────────────────────┘
```

### Key Design Decisions

1. **Separate Go repo** — decoupled from PHP monolith, independently deployable
2. **Shared MySQL database** — Go service reads existing tables + owns new livestream tables
3. **Shared Redis/Cache** — for token validation (if cache driver = redis) or direct DB fallback
4. **LiveKit** — handles all WebRTC complexity (media, scaling, recording)
5. **WebSocket** — Go service manages real-time chat/comments via WebSocket

---

## 3. Authentication Reuse Strategy

The Go service must authenticate requests from **two merchant platforms** and **one customer platform**. Here's how each works:

### 3.1 Shop Web Panel (Merchant) — PHP Session Auth

| Aspect | Detail |
|---|---|
| Auth mechanism | PHP Session (`PHPSESSID` cookie) |
| Storage | File system (`runtime/session/`) by default |
| Session key | `shop_info` → contains `id, account, name, role_id, shop_id, shop_name` |

**Challenge:** PHP sessions stored on the filesystem are not easily readable from Go.

**Solution Options (ranked):**

| # | Option | Pros | Cons | Recommended? |
|---|---|---|---|---|
| 1 | **Switch PHP session to Redis** | Go reads same Redis. Clean, standard. | Requires PHP config change | ✅ **Yes** |
| 2 | **PHP issues a short-lived JWT/token on demand** | No session sharing needed. Go validates JWT. | Requires PHP endpoint change | ✅ **Alternative** |
| 3 | **Go reads PHP session files** | No PHP changes | Fragile, coupled to PHP serialize format | ❌ No |
| 4 | **Internal auth proxy** | PHP validates, Go trusts | Extra hop, latency | ❌ No |

#### ✅ Recommended: Option 1 — Redis Session Store

**PHP side change** (`config/session.php`):
```php
return [
    'type'   => 'cache',    // was 'file'
    'store'  => 'redis',    // use Redis store from config/cache.php
    'expire' => 86400,
    'prefix' => 'likeshop_sess:',
    'name'   => 'PHPSESSID',
];
```

**Go side**: Read the `PHPSESSID` cookie → look up `likeshop_sess:{session_id}` in Redis → deserialize PHP session → extract `shop_info`.

**Go PHP session deserialization**: Use library [`github.com/yvasiyarov/php_session_serializer`](https://github.com/yvasiyarov/php_session_serializer) or a simple custom parser.

#### ✅ Alternative: Option 2 — Token Exchange Endpoint

Add a PHP endpoint that exchanges a valid session for a short-lived token:

```php
// app/shop/controller/LiveAuth.php
class LiveAuth extends ShopBase
{
    public function getToken()
    {
        // Already authenticated by ShopBase::initialize()
        $token = md5($this->admin_id . 'live' . time());
        Cache::set('live_token:' . $token, [
            'admin_id' => $this->admin_id,
            'shop_id'  => $this->shop_id,
            'type'     => 'shop',
        ], 300); // 5 min TTL
        return JsonServer::success('', ['live_token' => $token]);
    }
}
```

Go reads `live_token` from Redis to authenticate.

---

### 3.2 Shop Mobile H5 (Merchant) — Token Auth

| Aspect | Detail |
|---|---|
| Auth mechanism | `token` HTTP header |
| Storage | `ls_shop_session` DB table + Cache |
| Token format | `md5(admin_id + client + time)` |

**This is the easiest to reuse.** The Go service reads the same `token` header and validates it.

**Go validation flow:**
```
1. Read `token` from HTTP header
2. Look up in Redis cache (key = token value, prefix = cache prefix from config)
3. If cache miss → query `ls_shop_session` table:
   - WHERE token = ? AND expire_time > NOW()
4. JOIN `ls_shop_admin` (del=0, disable=0) to confirm admin is active
5. Extract: admin_id, shop_id, shop_name
6. Inject into request context
```

**Go code sketch:**
```go
func ShopAPIAuthMiddleware(db *sql.DB, rdb *redis.Client) gin.HandlerFunc {
    return func(c *gin.Context) {
        token := c.GetHeader("token")
        if token == "" {
            c.JSON(401, gin.H{"code": -1, "msg": "missing token"})
            c.Abort()
            return
        }

        // 1. Try cache first
        cacheKey := cachePrefix + token
        cached, err := rdb.Get(ctx, cacheKey).Result()
        if err == nil {
            // deserialize and set context
            var adminInfo AdminInfo
            json.Unmarshal([]byte(cached), &adminInfo)
            c.Set("admin_info", adminInfo)
            c.Next()
            return
        }

        // 2. Fallback to DB
        var info AdminInfo
        err = db.QueryRow(`
            SELECT a.id, a.account, a.name, a.shop_id, s.name as shop_name,
                   ss.token, ss.client
            FROM ls_shop_admin a
            JOIN ls_shop_session ss ON a.id = ss.admin_id
            JOIN ls_shop s ON s.id = a.shop_id
            WHERE ss.token = ? AND ss.expire_time > ?
              AND a.del = 0 AND a.disable = 0
        `, token, time.Now().Unix()).Scan(...)

        if err != nil {
            c.JSON(401, gin.H{"code": -1, "msg": "invalid token"})
            c.Abort()
            return
        }

        c.Set("admin_info", info)
        c.Next()
    }
}
```

> ⚠️ **Important**: The PHP cache uses a prefix `likeshopb2b2c-{db_name}-` (from `config/cache.php`). The Go service **must use the same prefix** when reading cached tokens. If cache driver is `file` instead of `redis`, Go must query the DB directly.

---

### 3.3 Customer (Viewer) — Token Auth

Customers authenticate via the existing `api` module (user-facing). The same token-based approach applies:

| Aspect | Detail |
|---|---|
| Auth mechanism | `token` HTTP header |
| Storage | `ls_user_session` or similar table |

The Go service validates customer tokens the same way (DB lookup on user session table).

---

### 3.4 Auth Summary Matrix

| Platform | Auth Method | Go Validation Strategy |
|---|---|---|
| Shop Web (`/shop`) | PHPSESSID cookie + PHP session | Redis session read **OR** token exchange endpoint |
| Shop Mobile H5 (`/shopapi`) | `token` header + `ls_shop_session` | Direct DB/Cache lookup ✅ |
| Customer App/H5 (`/api`) | `token` header + user session | Direct DB/Cache lookup ✅ |

---

## 4. Database Schema (New Tables)

The Go service creates its own tables in the **same MySQL database** with the `ls_` prefix.

```sql
-- ============================================================
-- Livestream Rooms
-- ============================================================
CREATE TABLE `ls_livestream_room` (
    `id`              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `shop_id`         INT UNSIGNED NOT NULL COMMENT 'Shop ID (ls_shop.id)',
    `admin_id`        INT UNSIGNED NOT NULL COMMENT 'Host admin (ls_shop_admin.id)',
    `title`           VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'Room title',
    `cover_image`     VARCHAR(500) NOT NULL DEFAULT '' COMMENT 'Cover image URL',
    `description`     TEXT COMMENT 'Room description',
    `status`          TINYINT NOT NULL DEFAULT 0 COMMENT '0=pending, 1=live, 2=ended, 3=cancelled',
    `scheduled_at`    INT UNSIGNED DEFAULT NULL COMMENT 'Scheduled start (unix timestamp)',
    `started_at`      INT UNSIGNED DEFAULT NULL COMMENT 'Actual start (unix timestamp)',
    `ended_at`        INT UNSIGNED DEFAULT NULL COMMENT 'End time (unix timestamp)',
    `livekit_room_id` VARCHAR(255) DEFAULT NULL COMMENT 'LiveKit room identifier',
    `viewer_count`    INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Peak viewer count',
    `like_count`      INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Total likes',
    `share_count`     INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Total shares',
    `replay_url`      VARCHAR(500) DEFAULT NULL COMMENT 'Replay video URL',
    `create_time`     INT UNSIGNED NOT NULL,
    `update_time`     INT UNSIGNED NOT NULL,
    `delete_time`     INT UNSIGNED DEFAULT NULL,
    INDEX `idx_shop_status` (`shop_id`, `status`),
    INDEX `idx_scheduled` (`scheduled_at`),
    INDEX `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Livestream rooms';

-- ============================================================
-- Room Products (products showcased during livestream)
-- ============================================================
CREATE TABLE `ls_livestream_product` (
    `id`              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `room_id`         BIGINT UNSIGNED NOT NULL COMMENT 'Room ID',
    `goods_id`        INT UNSIGNED NOT NULL COMMENT 'Product ID (ls_goods.id)',
    `sort`            INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Display order',
    `is_pinned`       TINYINT NOT NULL DEFAULT 0 COMMENT '1=currently pinned/featured',
    `create_time`     INT UNSIGNED NOT NULL,
    `update_time`     INT UNSIGNED NOT NULL,
    INDEX `idx_room` (`room_id`),
    UNIQUE `uniq_room_goods` (`room_id`, `goods_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Products in livestream';

-- ============================================================
-- Room Comments (persisted chat messages)
-- ============================================================
CREATE TABLE `ls_livestream_comment` (
    `id`              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `room_id`         BIGINT UNSIGNED NOT NULL COMMENT 'Room ID',
    `user_id`         INT UNSIGNED NOT NULL COMMENT 'User ID (customer or admin)',
    `user_type`       TINYINT NOT NULL DEFAULT 1 COMMENT '1=customer, 2=shop_admin',
    `content`         TEXT NOT NULL COMMENT 'Comment content',
    `type`            TINYINT NOT NULL DEFAULT 1 COMMENT '1=text, 2=system, 3=product_pin',
    `create_time`     INT UNSIGNED NOT NULL,
    INDEX `idx_room_time` (`room_id`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Livestream comments';

-- ============================================================
-- Room Viewers (tracking who watched)
-- ============================================================
CREATE TABLE `ls_livestream_viewer` (
    `id`              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `room_id`         BIGINT UNSIGNED NOT NULL,
    `user_id`         INT UNSIGNED NOT NULL COMMENT 'Customer user ID',
    `join_time`       INT UNSIGNED NOT NULL,
    `leave_time`      INT UNSIGNED DEFAULT NULL,
    `duration`        INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Watch duration in seconds',
    INDEX `idx_room` (`room_id`),
    INDEX `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Livestream viewers';
```

---

## 5. API Design

### 5.1 Merchant APIs (authenticated via shop token)

Base path: `/live/merchant`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/rooms` | Create a new livestream room |
| `GET` | `/rooms` | List merchant's rooms (with pagination) |
| `GET` | `/rooms/:id` | Get room details |
| `PUT` | `/rooms/:id` | Update room (title, cover, schedule) |
| `DELETE` | `/rooms/:id` | Delete/cancel a room |
| `POST` | `/rooms/:id/start` | Start the livestream → creates LiveKit room, returns join token |
| `POST` | `/rooms/:id/end` | End the livestream |
| `POST` | `/rooms/:id/products` | Add products to room |
| `DELETE` | `/rooms/:id/products/:product_id` | Remove product from room |
| `PUT` | `/rooms/:id/products/:product_id/pin` | Pin/unpin a product |
| `GET` | `/rooms/:id/token` | Get LiveKit join token (host role) |
| `GET` | `/rooms/:id/stats` | Get room statistics (viewers, comments, etc.) |

### 5.2 Customer APIs (authenticated via user token)

Base path: `/live/customer`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/rooms` | List active/upcoming livestreams |
| `GET` | `/rooms/:id` | Get room detail + products |
| `GET` | `/rooms/:id/token` | Get LiveKit join token (viewer role) |
| `GET` | `/rooms/:id/comments` | Get comment history |
| `WS` | `/rooms/:id/ws` | WebSocket for real-time comments + events |

### 5.3 WebSocket Message Types

```json
// Client → Server
{"type": "comment", "content": "Love this product!"}
{"type": "like"}

// Server → Client
{"type": "comment", "data": {"user": "Alice", "content": "Love this product!", "time": 1234567890}}
{"type": "viewer_count", "data": {"count": 1520}}
{"type": "product_pin", "data": {"goods_id": 42, "name": "...", "price": "99.00", "image": "..."}}
{"type": "room_ended", "data": {}}
{"type": "system", "data": {"message": "Welcome to the livestream!"}}
```

---

## 6. LiveKit Integration

### 6.1 Token Generation

LiveKit uses **JWT-based access tokens** for room access. The Go service generates these:

```go
import "github.com/livekit/protocol/auth"

func generateLiveKitToken(roomName, identity string, isHost bool) (string, error) {
    at := auth.NewAccessToken(os.Getenv("LIVEKIT_API_KEY"), os.Getenv("LIVEKIT_API_SECRET"))

    grant := &auth.VideoGrant{
        Room:     roomName,
        RoomJoin: true,
    }

    if isHost {
        grant.RoomCreate = true
        grant.RoomAdmin  = true
        grant.CanPublish = boolPtr(true)
    } else {
        // Viewer: subscribe only
        grant.CanPublish   = boolPtr(false)
        grant.CanSubscribe = boolPtr(true)
    }

    at.AddGrant(grant).
        SetIdentity(identity).
        SetValidFor(24 * time.Hour)

    return at.ToJWT()
}
```

### 6.2 LiveKit Webhook

LiveKit sends webhooks for room events. The Go service handles:

| Event | Action |
|---|---|
| `room_started` | Update room status to `live` |
| `room_finished` | Update room status to `ended`, record end time |
| `participant_joined` | Increment viewer count |
| `participant_left` | Record viewer leave time |
| `egress_ended` | Save replay URL when recording finishes |

---

## 7. Go Project Structure

```
likeshop-live/
├── cmd/
│   └── server/
│       └── main.go              # Entry point
├── internal/
│   ├── config/
│   │   └── config.go            # Configuration (env vars, YAML)
│   ├── middleware/
│   │   ├── shop_auth.go         # Shop token auth middleware
│   │   ├── shopapi_auth.go      # ShopAPI token auth middleware  
│   │   ├── customer_auth.go     # Customer token auth middleware
│   │   └── cors.go              # CORS middleware
│   ├── handler/
│   │   ├── merchant/
│   │   │   ├── room.go          # Room CRUD handlers
│   │   │   ├── product.go       # Product management handlers
│   │   │   └── stream.go        # Start/end stream handlers
│   │   ├── customer/
│   │   │   ├── room.go          # Room listing/detail
│   │   │   └── comment.go       # Comment history
│   │   └── webhook/
│   │       └── livekit.go       # LiveKit webhook handler
│   ├── service/
│   │   ├── room.go              # Room business logic
│   │   ├── product.go           # Product logic
│   │   ├── comment.go           # Comment logic
│   │   ├── livekit.go           # LiveKit SDK wrapper
│   │   └── auth.go              # Auth validation logic
│   ├── model/
│   │   ├── room.go              # Room model
│   │   ├── product.go           # Product model
│   │   ├── comment.go           # Comment model
│   │   └── viewer.go            # Viewer model
│   ├── ws/
│   │   ├── hub.go               # WebSocket hub (manages rooms)
│   │   ├── client.go            # WebSocket client connection
│   │   └── message.go           # Message types
│   └── pkg/
│       ├── response/
│       │   └── json.go          # Standardized JSON responses
│       ├── phpsession/
│       │   └── deserializer.go  # PHP session data deserializer
│       └── database/
│           └── mysql.go         # DB connection setup
├── migrations/
│   └── 001_create_livestream_tables.sql
├── config/
│   ├── config.yaml              # Default config
│   └── config.example.yaml
├── docker/
│   └── Dockerfile
├── go.mod
├── go.sum
├── Makefile
└── README.md
```

---

## 8. Configuration

```yaml
# config/config.yaml
server:
  port: 8080
  mode: release  # debug / release

database:
  host: ${DB_HOST:likeshop-mysql}
  port: ${DB_PORT:3306}
  name: ${DB_NAME:localhost_likeshopb2b2c}
  user: ${DB_USER:root}
  password: ${DB_PASSWORD:root}
  prefix: ls_                      # Must match PHP config

redis:
  host: ${REDIS_HOST:like-redis}
  port: ${REDIS_PORT:6379}
  password: ${REDIS_PASSWORD:}
  cache_prefix: "likeshopb2b2c-${DB_NAME}-"  # Must match PHP cache prefix!

livekit:
  host: ${LIVEKIT_HOST:http://localhost:7880}
  api_key: ${LIVEKIT_API_KEY:}
  api_secret: ${LIVEKIT_API_SECRET:}
  webhook_secret: ${LIVEKIT_WEBHOOK_SECRET:}

auth:
  # For shop web panel session auth
  session_store: redis             # 'redis' or 'token_exchange'
  session_prefix: "likeshop_sess:" # Must match PHP session prefix
```

> ⚠️ **Critical**: The `redis.cache_prefix` must exactly match the PHP cache config: `likeshopb2b2c-{database.database}-`. The Go service reads tokens cached by PHP using this prefix.

---

## 9. Implementation Phases

### Phase 1: Foundation (Week 1)
- [ ] Initialize Go project with Gin framework
- [ ] Set up database connection + GORM models
- [ ] Implement `shopapi` token auth middleware (easiest, most critical)
- [ ] Room CRUD APIs (create, list, get, update, delete)
- [ ] Database migrations

### Phase 2: LiveKit Integration (Week 2)
- [ ] LiveKit token generation (host & viewer)
- [ ] Start/end livestream flow
- [ ] LiveKit webhook handler
- [ ] Room status management (pending → live → ended)

### Phase 3: Real-time Features (Week 3)
- [ ] WebSocket hub for live comments
- [ ] Comment persistence
- [ ] Product pinning during livestream
- [ ] Viewer tracking

### Phase 4: Customer APIs (Week 3-4)
- [ ] Customer auth middleware
- [ ] Customer room listing (active/upcoming)
- [ ] Customer LiveKit token (viewer role)
- [ ] Comment history API

### Phase 5: Shop Web Panel Auth (Week 4)
- [ ] Switch PHP session to Redis (config change)
- [ ] Go PHP session deserializer
- [ ] Shop web panel auth middleware
- [ ] **OR** implement token exchange endpoint

### Phase 6: Polish & Deploy (Week 5)
- [ ] Replay support (LiveKit Egress)
- [ ] Statistics/analytics
- [ ] Rate limiting
- [ ] Docker setup
- [ ] Nginx routing config
- [ ] Testing

---

## 10. Tech Stack

| Layer | Technology |
|---|---|
| Language | Go 1.22+ |
| HTTP Framework | [Gin](https://github.com/gin-gonic/gin) |
| ORM | [GORM](https://gorm.io/) |
| WebSocket | [gorilla/websocket](https://github.com/gorilla/websocket) |
| LiveKit SDK | [livekit/server-sdk-go](https://github.com/livekit/server-sdk-go) |
| Redis | [go-redis/redis](https://github.com/redis/go-redis) |
| Config | [Viper](https://github.com/spf13/viper) |
| Migration | [golang-migrate](https://github.com/golang-migrate/migrate) |
| Logging | [Zap](https://github.com/uber-go/zap) |

---

## 11. Nginx Configuration

```nginx
upstream php_backend {
    server 127.0.0.1:9000;  # PHP-FPM
}

upstream go_live_backend {
    server 127.0.0.1:8080;  # Go livestream service
}

server {
    listen 80;
    server_name shop.example.com;

    # Existing PHP routes (unchanged)
    location /shop/ {
        # ... existing PHP config
    }

    location /shopapi/ {
        # ... existing PHP config
    }

    location /api/ {
        # ... existing PHP config
    }

    # NEW: Livestream Go service
    location /live/ {
        proxy_pass http://go_live_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";  # WebSocket support
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;  # Long timeout for WebSocket
    }
}
```

---

## 12. Key Considerations

### 12.1 Cache Driver Awareness

The PHP system's cache can be either **file** or **redis** (see `config/cache.php`):
```php
'default' => env('cache.driver', 'file'),
```

- If **Redis**: Go reads tokens directly from Redis ✅
- If **File**: Go must always query the database for token validation (slightly slower but still works) ⚠️

**Recommendation**: Switch cache driver to Redis for production. This benefits both the PHP app (performance) and the Go service (token sharing).

### 12.2 Table Prefix

All LikeShop tables use the `ls_` prefix. The Go service **must** use the same prefix in GORM:

```go
db, _ := gorm.Open(mysql.Open(dsn), &gorm.Config{
    NamingStrategy: schema.NamingStrategy{
        TablePrefix: "ls_",
    },
})
```

### 12.3 PHP Serialization in Cache

PHP's `Cache::set()` stores data in PHP serialized format (not JSON). The Go service needs to handle this when reading from Redis:

```go
// PHP stores: s:123:"a:5:{s:2:\"id\";i:1;...}"
// Go must deserialize PHP serialization format

import "github.com/elliotchance/phpserialize"

func deserializePHPCache(data string) (map[string]interface{}, error) {
    result, err := phpserialize.Decode(data)
    // ...
}
```

**Alternative**: If using the token exchange approach (Option 2 in section 3.1), Go stores its own data in JSON format, avoiding PHP serialization entirely.

### 12.4 CORS

The Go service must allow cross-origin requests from the shop panel domain:
```go
func CORSMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        c.Header("Access-Control-Allow-Origin", "*")
        c.Header("Access-Control-Allow-Headers", "Content-Type, token, Authorization")
        c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        if c.Request.Method == "OPTIONS" {
            c.AbortWithStatus(204)
            return
        }
        c.Next()
    }
}
```

---

## 13. Sequence Diagrams

### 13.1 Merchant Starts a Livestream

```
Merchant (H5)          Go Service              LiveKit Server          DB
     │                      │                        │                  │
     │── POST /live/merchant/rooms ──►               │                  │
     │   {title, cover, products}    │               │                  │
     │                      │────── INSERT room ──────────────────────►│
     │◄── 201 {room_id} ───│                        │                  │
     │                      │                        │                  │
     │── POST /rooms/:id/start ────►                 │                  │
     │                      │── CreateRoom() ───────►│                  │
     │                      │◄── room_name ─────────│                  │
     │                      │── GenerateToken(host)──►                  │
     │                      │◄── JWT token ─────────│                  │
     │                      │── UPDATE room status=1 ────────────────►│
     │◄── {livekit_token, ws_url} ──│                │                  │
     │                      │                        │                  │
     │── Connect WebRTC ────────────────────────────►│                  │
     │   (using JWT token)   │                       │                  │
```

### 13.2 Customer Joins & Comments

```
Customer (App)         Go Service              LiveKit Server          DB
     │                      │                        │                  │
     │── GET /live/customer/rooms ─►                 │                  │
     │◄── [{room1}, {room2}] ──────│                 │                  │
     │                      │                        │                  │
     │── GET /rooms/:id/token ────►                  │                  │
     │                      │── GenerateToken(viewer)─►                 │
     │                      │◄── JWT token ─────────│                  │
     │◄── {livekit_token} ──│                        │                  │
     │                      │                        │                  │
     │── Connect WebRTC ────────────────────────────►│ (view stream)    │
     │── Connect WebSocket ─►│                       │                  │
     │                      │                        │                  │
     │── WS: {"type":"comment", "content":"Nice!"} ─►                  │
     │                      │── INSERT comment ──────────────────────►│
     │                      │── Broadcast to all WS clients            │
     │◄── WS: {"type":"comment", "data":{...}} ─────│                  │
```

---

## 14. Decision: Recommended Approach

Based on the analysis, here is the **recommended strategy**:

### For `shopapi` (Mobile H5 Merchant) — **Direct Token Validation** ✅
- Highest priority, most straightforward
- Go reads the `token` header and validates against `ls_shop_session` table
- If Redis cache is enabled, check Redis first (with PHP cache prefix)
- No changes needed on the PHP side

### For `shop` (Web Panel Merchant) — **Token Exchange Endpoint** ✅
- Add one small PHP endpoint (`LiveAuth::getToken`) that issues a `live_token`
- Web panel JS calls this endpoint before connecting to the Go service
- Go validates `live_token` from Redis (stored as JSON, no PHP deserialization needed)
- Minimal PHP changes, cleanest separation of concerns

### For Customer (Viewer) — **Direct Token Validation** ✅
- Same approach as `shopapi` but against user session tables
- Go reads `token` header from customer requests

This approach:
- ✅ Requires **minimal** PHP changes (one new endpoint)
- ✅ Avoids PHP session file parsing complexity
- ✅ Works with both file and Redis cache drivers
- ✅ Keeps the Go service cleanly decoupled
- ✅ Supports both merchant platforms (web + H5) seamlessly

---

## Next Steps

1. **Confirm approach** — Review this document and confirm the auth strategy
2. **Set up LiveKit** — Deploy LiveKit server (cloud or self-hosted)
3. **Initialize Go project** — I can scaffold the complete Go project structure
4. **Implement incrementally** — Follow the phases in Section 9

Would you like me to proceed with scaffolding the Go project?
