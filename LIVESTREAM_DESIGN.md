# Livestream Feature — Design Document

> Context: LikeShop B2B2C platform | Stack: PHP (existing) + Go (new) + LiveKit

---

## Overview

A new **Go microservice** handles all livestream functionality. It reuses the existing LikeShop authentication infrastructure without modifying the PHP codebase (except one small bridge endpoint for the web panel).

Merchants can create and broadcast livestreams. Customers can watch, comment, and purchase products during a stream.

---

## Platforms

| Role | Platform | Auth Mechanism |
|---|---|---|
| Merchant (broadcaster) | Web Panel (`shop`) | PHP Session → bridge token |
| Merchant (broadcaster) | Mobile / H5 (`shopapi`) | Token header (direct reuse) |
| Customer (viewer) | Customer App / H5 (`api`) | Customer token (same pattern) |

---

## Authentication Reuse Strategy

### Mobile / H5 Merchants — Zero PHP changes

The `shopapi` token already lives in `ls_shop_session`. The Go server validates it by querying the same MySQL table directly, mirroring the logic in `app/shopapi/validate/TokenValidate.php`:

```sql
SELECT ss.admin_id, ss.shop_id, ss.client,
       a.name, a.account, s.shop_name
FROM   ls_shop_session ss
JOIN   ls_shop_admin a ON a.id = ss.admin_id
JOIN   ls_shop s       ON s.id = ss.shop_id
WHERE  ss.token        = ?
  AND  ss.expire_time  > UNIX_TIMESTAMP()
  AND  a.del           = 0
  AND  a.disable       = 0
```

Token is read from the `token` HTTP header — identical to how `shopapi` middleware works.

### Web Panel Merchants — One PHP bridge endpoint

The web panel uses PHP file sessions (`PHPSESSID`) which Go cannot read. Solution: add a single action to `app/shop/controller/` that writes a token into `ls_shop_session` (client = 5, PC) and returns it. The JS frontend sends this token to the Go server, which validates it with the same query above.

```
POST /shop/livestream/issue-token
Cookie: PHPSESSID=xxx          ← PHP validates via ShopBase::checkLogin()
← Response: { "token": "abc123", "expires_in": 86400 }
```

After this, the web panel merchant talks to Go using `token: abc123` header — indistinguishable from a mobile merchant.

### Redis Cache (optional optimisation)

If Redis is configured, PHP stores tokens with the key prefix `likeshopb2b2c-<database_name>-`. The Go server can check Redis before hitting MySQL to reduce DB load.

---

## Go Server — API Endpoints

### Merchant endpoints (require valid merchant token)

| Method | Path | Description |
|---|---|---|
| `POST` | `/merchant/room/create` | Create a new livestream room |
| `DELETE` | `/merchant/room/:id` | End / close a room |
| `GET` | `/merchant/room/:id/livekit-token` | Get LiveKit publisher token |
| `GET` | `/merchant/rooms` | List own past/live rooms |

### Viewer endpoints (require valid customer token)

| Method | Path | Description |
|---|---|---|
| `GET` | `/viewer/room/:id` | Get room info + LiveKit subscriber token |
| `POST` | `/viewer/room/:id/comment` | Post a comment |
| `GET` | `/viewer/room/:id/comments` | List comments (paginated) |

---

## LiveKit Integration

Uses the official [livekit-server-sdk-go](https://github.com/livekit/server-sdk-go).

| Role | LiveKit grants |
|---|---|
| Merchant (broadcaster) | `RoomJoin` + `CanPublish` |
| Customer (viewer) | `RoomJoin` + `CanSubscribe` |

The Go server never exposes LiveKit API keys to clients. It issues short-lived room tokens server-side after authenticating the user.

---

## New Database Tables

Added to the **same MySQL database** (prefix `ls_`):

```sql
-- Livestream rooms created by merchants
CREATE TABLE ls_livestream_room (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  shop_id      INT NOT NULL,
  admin_id     INT NOT NULL,
  livekit_room VARCHAR(64) NOT NULL,
  title        VARCHAR(255),
  cover        VARCHAR(512),
  status       TINYINT DEFAULT 0,   -- 0=scheduled 1=live 2=ended
  started_at   INT,
  ended_at     INT,
  create_time  INT,
  update_time  INT
);

-- Viewer comments during a stream
CREATE TABLE ls_livestream_comment (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  room_id     INT NOT NULL,
  user_id     INT NOT NULL,
  content     TEXT,
  create_time INT
);
```

---

## Architecture Diagram

```
                ┌──────────────────────────────────────┐
                │         Go LiveStream Server          │
                │                                      │
  Merchant ────►│  /merchant/room/create               │
  (shopapi tok) │  /merchant/room/:id/livekit-token    │
  (shop bridge) │                                      │
                │  Auth Middleware                      │
                │  1. Read "token" header               │
                │  2. Redis lookup (optional)           │
                │  3. MySQL ls_shop_session query       │
                │                                      │
  Customer ────►│  /viewer/room/:id                    │
                │  /viewer/room/:id/comment            │
                │                                      │
                └───────────────┬──────────────────────┘
                                │
               ┌────────────────┴──────────────────┐
               │   Shared Infrastructure            │
               │   MySQL  — same DB, new ls_ tables │
               │   Redis  — same instance           │
               │   LiveKit — new service            │
               └───────────────────────────────────┘
```

---

## Full Flow (Mermaid)

```mermaid
sequenceDiagram
    participant WEB as Shop Web Panel<br/>(PHP Session)
    participant H5 as ShopAPI Mobile/H5<br/>(Token)
    participant PHP as PHP Server
    participant GO as Go LiveStream Server
    participant DB as MySQL<br/>(ls_shop_session)
    participant LK as LiveKit

    rect rgb(240, 248, 255)
        Note over WEB,PHP: Web Panel Merchant Flow
        WEB->>PHP: POST /shop/livestream/issue-token<br/>Cookie: PHPSESSID=xxx
        PHP->>PHP: ShopBase::checkLogin()<br/>validates PHP session
        PHP->>DB: INSERT/UPDATE ls_shop_session<br/>(client=5, token=md5(...))
        PHP-->>WEB: { token: "abc123" }
    end

    rect rgb(240, 255, 240)
        Note over H5,PHP: Mobile/H5 Merchant Flow
        H5->>PHP: POST /shopapi/account/login<br/>{ account, password, client }
        PHP->>DB: INSERT/UPDATE ls_shop_session<br/>(client=6, token=md5(...))
        PHP-->>H5: { token: "xyz789" }
    end

    rect rgb(255, 248, 220)
        Note over WEB,LK: Create Livestream Room (same for both platforms)
        WEB->>GO: POST /merchant/room/create<br/>Header: token abc123
        H5->>GO: POST /merchant/room/create<br/>Header: token xyz789

        GO->>DB: Validate token in ls_shop_session<br/>JOIN ls_shop_admin AND ls_shop<br/>check expire_time, del=0, disable=0

        alt Token valid
            DB-->>GO: admin_id, shop_id, shop_name
            GO->>LK: Create room via LiveKit SDK
            LK-->>GO: room_name
            GO->>DB: INSERT ls_livestream_room<br/>(shop_id, admin_id, livekit_room)
            GO->>LK: Issue publisher token<br/>(RoomJoin + CanPublish)
            LK-->>GO: livekit_token
            GO-->>WEB: { room_id, livekit_token }
            GO-->>H5: { room_id, livekit_token }
        else Token invalid or expired
            DB-->>GO: no rows
            GO-->>WEB: { code: -1, msg: "Unauthorized" }
            GO-->>H5: { code: -1, msg: "Unauthorized" }
        end
    end

    rect rgb(255, 240, 240)
        Note over LK: Customer (Viewer) Flow
        participant CUS as Customer App
        CUS->>GO: GET /viewer/room/:id<br/>Header: token user_token
        GO->>DB: Validate customer token<br/>in ls_user_session
        DB-->>GO: user_id
        GO->>LK: Issue subscriber token<br/>(RoomJoin + CanSubscribe)
        LK-->>GO: livekit_token
        GO-->>CUS: { livekit_token }
        CUS->>LK: Connect as subscriber
        WEB->>LK: Connect as publisher
    end
```

---

## What Changes in the PHP Codebase

| Change | File | Required? |
|---|---|---|
| New bridge endpoint to issue token | `app/shop/controller/Livestream.php` | Yes — web panel only |
| New route for the bridge endpoint | `route/shop.php` or similar | Yes |
| Everything else | — | No changes needed |

The `shopapi` mobile/H5 path requires **zero PHP changes**.

---

## PHP Changes Needed (Only For Web Panel)

```
app/shop/controller/Livestream.php   ← new file, one action: issueToken()
```

The action:
1. Relies on `ShopBase::checkLogin()` (already runs automatically) to confirm the admin is authenticated via PHP session
2. Generates `md5($this->admin_id . 5 . time())`
3. Writes to `ls_shop_session` (same table `shopapi` uses, client = 5)
4. Returns the token as JSON

No changes to middleware, session config, or any existing controller.
