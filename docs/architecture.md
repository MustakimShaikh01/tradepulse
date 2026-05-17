# System Architecture

## Overview

TradePulse AI follows a **microservice-lite** architecture — logically separated services running in a single Docker Compose stack for the MVP, designed to extract into independent deployments when load demands it.

---

## High-Level Diagram

```
┌─────────────────────────────────────────────────┐
│                 React SPA (Vite)                 │
│   Dashboard · Watchlist · Portfolio · Alerts     │
└──────────────────────┬──────────────────────────┘
                       │  REST + WebSocket
┌──────────────────────▼──────────────────────────┐
│              API Gateway (FastAPI)               │
│     Auth · Rate Limiting · Request Routing       │
└───────┬──────────────┬──────────────┬────────────┘
        │              │              │
┌───────▼───┐  ┌───────▼───┐  ┌──────▼──────┐
│  Market   │  │   Alert   │  │  AI Service │
│  Service  │  │  Engine   │  │  (LLM/ML)   │
└───────┬───┘  └───────┬───┘  └──────┬──────┘
        │              │             │
┌───────▼──────────────▼─────────────▼──────────┐
│         Redis Pub/Sub + Task Queue             │
└───────────────────────┬────────────────────────┘
                        │
┌───────────────────────▼────────────────────────┐
│                  PostgreSQL                     │
└─────────────────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────┐
│       External APIs (FYERS / Angel One)         │
└─────────────────────────────────────────────────┘
```

---

## Services Breakdown

### 1. Market Data Service

**Responsibility:** Maintain live price streams from broker APIs and broadcast ticks to subscribed clients.

| Concern | Solution |
|---------|----------|
| Inbound data | FYERS/Angel One WebSocket |
| Fan-out to clients | Redis Pub/Sub |
| Historical candles | PostgreSQL `stock_ticks` |
| Client protocol | FastAPI WebSocket endpoint |

**Data flow:**
```
Broker WebSocket → Market Service → Redis channel `ticks:{symbol}` → Client WS
```

---

### 2. Alert Engine

**Responsibility:** Evaluate user-defined conditions every tick and fire notifications.

| Concern | Solution |
|---------|----------|
| Rule storage | PostgreSQL `alerts` table |
| Evaluation | Celery worker subscribes to Redis tick channel |
| Notification dispatch | Notification Service via task queue |
| Supported conditions | Price threshold, RSI, EMA crossover, volume spike |

**Condition evaluation loop:**
```
Redis tick → Celery task → load active rules → evaluate → fire if match
```

---

### 3. AI Service

**Responsibility:** Generate market summaries, sentiment scores, and answer user queries.

| Phase | Approach |
|-------|----------|
| Phase 1 | Rule-based templates |
| Phase 2 | XGBoost / LSTM for trend prediction |
| Phase 3 | LLM (OpenAI / local Ollama) with RAG |

---

### 4. Portfolio Service

**Responsibility:** Track holdings, compute P&L, and expose risk metrics.

- Reads from `portfolios` and `stock_ticks`
- P&L = `(current_price − avg_price) × quantity`
- Daily gain/loss computed at end of session

---

### 5. Notification Service

**Responsibility:** Deliver alerts to Telegram, Email, and in-app channels.

| Channel | Library |
|---------|---------|
| Telegram | `python-telegram-bot` |
| Email | `fastapi-mail` + SMTP |
| In-app | WebSocket push to user session |

---

## WebSocket Architecture

```
Client connects → /ws/{user_id}
  └─ Server stores connection in memory map
  └─ Subscribes user's watchlist symbols to Redis
  └─ Redis delivers ticks → server pushes to client

Message format (JSON):
{
  "type": "tick",
  "symbol": "RELIANCE",
  "price": 2987.50,
  "change_pct": -0.42,
  "volume": 1240000,
  "ts": "2026-05-17T08:00:00Z"
}
```

---

## Scalability Path

| Stage | Setup |
|-------|-------|
| MVP | Single Docker Compose host |
| Growth | Separate containers per service, shared Redis/Postgres |
| Scale | Kubernetes + Kafka replacing Redis Pub/Sub |
| Enterprise | AWS ECS + RDS + ElastiCache |
