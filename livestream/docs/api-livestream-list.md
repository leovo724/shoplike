# `GET /api/livestream/list` — API Specification

**Version:** 1.0
**Date:** 2026-02-26
**Author:** Backend Team

---

## Overview

Returns a list of all currently active livestream sessions, each enriched with a live viewer count pulled from LiveKit. Intended for the viewer-facing stream discovery page.

---

## Endpoint

```
GET /api/livestream/list
```

**Base URL:** `http(s)://<host>/api/livestream/list`
**Authentication:** None — open to all callers.
**Content-Type:** `application/json`

---

## Request

No path parameters, query parameters, or request body.

---

## Response

### `200 OK`

Returns a JSON array of active stream objects, ordered by `startTime` descending (most recently started first).

**Returns an empty array `[]` when no streams are active — never `null`.**

```json
[
  {
    "roomName":   "room-3f9a1b2c",
    "merchantId": "merchant-42",
    "title":      "Summer Sale Live",
    "startTime":  1740556800,
    "viewerCount": 134
  },
  {
    "roomName":   "room-7d4e8f01",
    "merchantId": "merchant-7",
    "title":      "",
    "startTime":  1740554400,
    "viewerCount": 0
  }
]
```

### Response Fields

| Field | Type | Always present | Description |
|---|---|---|---|
| `roomName` | `string` | Yes | Unique room identifier. Use as the `:roomId` param when calling join or navigating to `/watch/:roomId`. |
| `merchantId` | `string` | Yes | ID of the merchant running the stream. |
| `title` | `string` | Yes | Broadcaster-entered stream title. May be an empty string `""` if the broadcaster did not provide one — handle this in the UI (e.g. fall back to `roomName`). |
| `startTime` | `number` | Yes | Unix timestamp (seconds) when the stream started. |
| `viewerCount` | `number` | Yes | Current number of participants in the LiveKit room at the moment this request was served. Includes the broadcaster, so actual viewer count is `viewerCount - 1`. If the LiveKit call fails for a room, this field will be `0`. |

### `500 Internal Server Error`

Returned if the database query fails.

```json
{ "error": "failed to list streams" }
```

---

## Behavior Notes

- **Viewer count includes the broadcaster.** If you want to display "viewers only", subtract 1 when `viewerCount > 0`.
- **Stale sessions.** A session stays `status=live` in the DB until the broadcaster explicitly ends the stream via `POST /api/livestream/:roomId/end`. If a broadcaster disconnects ungracefully (e.g. closes the tab), the session will still appear in this list until the LiveKit `EmptyTimeout` (60 s) elapses and the server marks it ended — this is a known limitation in v1.
- **LiveKit failure is non-fatal.** If fetching participants for a specific room fails (e.g. room already gone from LiveKit), that stream entry is still returned with `viewerCount: 0` rather than omitted.
- **No pagination.** All active streams are returned in a single response. Pagination can be added in v2 if needed.

---

## Recommended Polling Interval

This endpoint has no WebSocket or SSE equivalent. The FE should poll on a fixed interval:

- **10 seconds** is the suggested default.
- Poll on page focus regain (using `visibilitychange` event) to refresh immediately when the user tabs back in.

---

## UI Recommendations

| Scenario | Suggested handling |
|---|---|
| `title === ""` | Display `roomName` as a fallback title |
| `viewerCount === 0` | Show "0 watching" — do not hide the stream |
| Display viewers | Show `Math.max(0, viewerCount - 1)` to exclude the broadcaster |
| Empty array | Show "No active livestreams right now. Check back soon." |
| Network / 500 error | Keep showing the last successful list; optionally show a subtle "refresh failed" indicator |
| Loading (first fetch) | Show a skeleton or spinner; do not render an empty-state message until the first response arrives |

---

## Joining a Stream

Once the user selects a stream, navigate to `/watch/:roomName` or call:

```
POST /api/livestream/join
Content-Type: application/json

{ "roomId": "<roomName>", "username": "<displayName>" }
```

This returns `{ token, wsUrl }` for connecting to LiveKit.

---

## Related Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/livestream/:roomId/info` | Get participant count for a single room (no DB involved) |
| `POST /api/livestream/join` | Get a viewer token to join a specific room |
| `POST /api/livestream/create` | *(merchant)* Start a new stream |
| `POST /api/livestream/:roomId/end` | *(merchant)* End a stream |
