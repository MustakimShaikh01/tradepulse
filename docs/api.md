# API Reference

Base URL: `https://api.tradepulse.ai/v1`  
All endpoints require `Authorization: Bearer <token>` unless marked **public**.

Interactive docs available at `/docs` (Swagger) and `/redoc`.

---

## Authentication

### `POST /auth/register` — public

```json
// Request
{
  "name": "Mustafa Khan",
  "email": "mustafa@example.com",
  "password": "SecurePass123!"
}

// Response 201
{
  "id": "uuid",
  "email": "mustafa@example.com",
  "access_token": "eyJ..."
}
```

---

### `POST /auth/login` — public

```json
// Request
{ "email": "mustafa@example.com", "password": "SecurePass123!" }

// Response 200
{ "access_token": "eyJ...", "token_type": "bearer" }
```

---

## Market Data

### `GET /market/quote/{symbol}` — public

Returns latest price snapshot.

```json
// GET /market/quote/RELIANCE
{
  "symbol": "RELIANCE",
  "price": 2987.50,
  "change": -12.30,
  "change_pct": -0.41,
  "volume": 1240000,
  "high": 3005.00,
  "low": 2975.00,
  "ts": "2026-05-17T08:15:00Z"
}
```

---

### `GET /market/movers` — public

Returns top gainers and losers.

```json
{
  "gainers": [{ "symbol": "TATAMOTORS", "change_pct": 3.2 }],
  "losers":  [{ "symbol": "HDFC", "change_pct": -2.1 }]
}
```

---

### `GET /market/candles/{symbol}`

Query params: `interval` (1m, 5m, 15m, 1h, 1d), `from`, `to` (ISO timestamps)

```json
[
  { "ts": "2026-05-17T09:15:00Z", "open": 2980, "high": 2995, "low": 2975, "close": 2987, "volume": 450000 }
]
```

---

## Watchlists

### `GET /watchlists`

Returns all watchlists for the authenticated user.

### `POST /watchlists`

```json
// Request
{ "name": "Swing Trades" }

// Response 201
{ "id": "uuid", "name": "Swing Trades", "items": [] }
```

### `POST /watchlists/{id}/items`

```json
{ "symbol": "INFY" }
```

### `DELETE /watchlists/{id}/items/{symbol}`

---

## Alerts

### `GET /alerts`

Returns all alerts for the authenticated user.

### `POST /alerts`

```json
// Request
{
  "symbol": "RELIANCE",
  "condition": "price_above",
  "params": { "threshold": 3000 },
  "channels": ["telegram", "in_app"]
}

// Response 201
{ "id": "uuid", "status": "active" }
```

### `PATCH /alerts/{id}`

```json
{ "status": "paused" }
```

### `DELETE /alerts/{id}`

---

## Portfolio

### `GET /portfolio`

Returns holdings with live P&L calculated server-side.

```json
{
  "holdings": [
    {
      "symbol": "RELIANCE",
      "quantity": 10,
      "avg_price": 2800.00,
      "current_price": 2987.50,
      "pnl": 1875.00,
      "pnl_pct": 6.70
    }
  ],
  "total_invested": 280000,
  "current_value": 298750,
  "total_pnl": 18750
}
```

### `POST /portfolio/transactions`

```json
{
  "symbol": "INFY",
  "type": "BUY",
  "quantity": 5,
  "price": 1450.00,
  "traded_at": "2026-05-17T10:30:00Z"
}
```

---

## AI Insights

### `GET /ai/summary`

Returns today's AI-generated market summary.

```json
{
  "summary": "BankNifty declined 1.2% amid weak Q4 earnings from major PSU banks. IT sector showed strength driven by USD appreciation.",
  "sentiment": "bearish",
  "confidence": 0.74,
  "generated_at": "2026-05-17T08:00:00Z"
}
```

### `POST /ai/chat`

```json
// Request
{ "message": "Which stocks are showing bullish momentum today?" }

// Response
{ "reply": "TATAMOTORS, BAJFINANCE, and SUNPHARMA are showing strong bullish momentum..." }
```

---

## WebSocket

### `WS /ws/{user_id}`

Connect once per session. Subscribe to symbols by sending a JSON message:

```json
// Client → Server: subscribe
{ "action": "subscribe", "symbols": ["RELIANCE", "NIFTY50"] }

// Client → Server: unsubscribe
{ "action": "unsubscribe", "symbols": ["RELIANCE"] }

// Server → Client: tick
{ "type": "tick", "symbol": "RELIANCE", "price": 2990.00, "change_pct": -0.30, "ts": "..." }

// Server → Client: alert fired
{ "type": "alert", "alert_id": "uuid", "symbol": "RELIANCE", "message": "Price crossed ₹3000" }
```

---

## Error Format

All errors follow RFC 7807 Problem Details:

```json
{
  "status": 422,
  "title": "Validation Error",
  "detail": "Symbol must be uppercase NSE/BSE ticker",
  "errors": [{ "field": "symbol", "msg": "string does not match pattern" }]
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation |
| 401 | Missing or invalid token |
| 403 | Forbidden (RBAC) |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
