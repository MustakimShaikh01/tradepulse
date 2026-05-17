# Tech Stack

Every tool is chosen deliberately. This doc explains what we use and why.

---

## Frontend

| Tool | Version | Why |
|------|---------|-----|
| React | 18 | Component model, huge ecosystem |
| Vite | 5 | Fast HMR, lean builds |
| TypeScript | 5 | Type safety across services boundary |
| pnpm | 9 | Faster installs, strict deps |
| TailwindCSS | 3 | Utility-first, fintech UI consistency |
| Zustand | 4 | Minimal global state (no Redux boilerplate) |
| React Query | 5 | Server state, caching, background refetch |
| Recharts | 2 | Lightweight charts (Phase 1) |
| TradingView Widgets | — | Professional candlestick charts (Phase 2) |
| Socket.IO client | 4 | WebSocket with auto-reconnect |

### Frontend Structure

```
frontend/src/
├── app/              # App bootstrap, providers
├── components/       # Shared UI components
├── features/
│   ├── dashboard/    # Market overview page
│   ├── portfolio/    # Holdings + P&L
│   ├── watchlist/    # Custom watchlists
│   ├── alerts/       # Alert CRUD + history
│   └── ai-assistant/ # Chat interface
├── hooks/            # useWebSocket, usePortfolio, etc.
├── services/         # API client (axios instances)
├── store/            # Zustand slices
├── websocket/        # WS connection manager
├── layouts/          # AppLayout, AuthLayout
└── pages/            # Route-level components
```

---

## Backend

| Tool | Version | Why |
|------|---------|-----|
| Python | 3.12 | Performance improvements, native async |
| FastAPI | 0.111 | Async, built-in WebSocket, auto OpenAPI docs |
| SQLAlchemy | 2 | Async ORM, clean models |
| Alembic | 1.13 | Declarative DB migrations |
| PostgreSQL | 16 | ACID, JSONB for flexible alert rules |
| Redis | 7 | Pub/Sub tick fan-out + Celery broker |
| Celery | 5 | Background task queue for alert evaluation |
| Pydantic | 2 | Schema validation, serialization |
| python-jose | — | JWT encode/decode |
| passlib | — | bcrypt password hashing |

### Backend Structure

```
backend/
├── app/
│   ├── api/          # Route handlers (v1/)
│   ├── core/         # Config, security, dependencies
│   ├── models/       # SQLAlchemy ORM models
│   ├── schemas/      # Pydantic request/response models
│   ├── services/     # Business logic layer
│   ├── websocket/    # WS connection manager
│   ├── workers/      # Celery tasks (alerts, notifs)
│   └── ai/           # AI/ML modules
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── websocket/
│   └── e2e/
├── alembic/          # Migration scripts
└── docker/
```

---

## Infrastructure

| Tool | Purpose |
|------|---------|
| Docker Compose | Local dev orchestration |
| Nginx | Reverse proxy, static files |
| GitHub Actions | CI — lint, test, build |
| Vercel | Frontend hosting |
| Railway / Render | Backend hosting (MVP) |
| AWS ECS | Production backend (scale) |

---

## Market Data APIs

| API | Use case |
|-----|---------|
| [FYERS API](https://fyers.in/products/api/) | Live streaming, historical OHLCV |
| [Angel One SmartAPI](https://smartapi.angelone.in/) | Alternate broker, options data |

Both support WebSocket tick streams. Start with one; abstract behind a `MarketDataProvider` interface so switching is seamless.

---

## AI / ML Libraries

| Library | Phase | Purpose |
|---------|-------|---------|
| `scikit-learn` | 1 | Feature engineering, baseline models |
| `xgboost` | 2 | Trend classification |
| `tensorflow` / `pytorch` | 2 | LSTM for time-series prediction |
| `prophet` | 2 | Seasonal trend detection |
| `openai` | 3 | GPT-4o for market summaries |
| `langchain` | 3 | RAG pipeline for AI assistant |
| `ollama` | 3 | Local LLM option (no API cost) |
