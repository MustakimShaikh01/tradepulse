# Development Roadmap

**Duration:** 8 weeks  
**Team:** Solo or 2-person  
**Goal:** Production-ready MVP at end of Phase 5

---

## Phase 1 — Foundation (Week 1–2)

> Get the skeleton standing. Auth works. Database migrates. Docker runs.

### Backend
- [ ] FastAPI project scaffold with folder structure
- [ ] PostgreSQL + Alembic migrations for all tables
- [ ] User registration and login (`/auth/register`, `/auth/login`)
- [ ] JWT middleware and `get_current_user` dependency
- [ ] Health check endpoint (`GET /health`)
- [ ] Docker Compose with postgres + redis + api
- [ ] `.env.example` with all required keys

### Frontend
- [ ] Vite + React + TypeScript project scaffold
- [ ] TailwindCSS configured
- [ ] Zustand store setup
- [ ] Axios instance with auth interceptor
- [ ] Login and Register pages
- [ ] Protected route wrapper
- [ ] App shell with sidebar navigation

### Testing
- [ ] `conftest.py` with async db client fixture
- [ ] Auth unit tests (register, login, wrong password)
- [ ] Vitest setup with first component smoke test

### Deliverable
Working login flow. User can register, log in, and land on an empty dashboard.

---

## Phase 2 — Real-Time Market System (Week 3–4)

> The core product. Live prices in the browser.

### Backend
- [ ] Broker API integration (FYERS or Angel One) — auth + session
- [ ] Market Data Service — subscribe to tick stream
- [ ] Redis Pub/Sub publisher for each symbol tick
- [ ] FastAPI WebSocket endpoint `/ws/{user_id}`
- [ ] Watchlist CRUD endpoints
- [ ] Historical candles endpoint with interval support
- [ ] Quote snapshot endpoint (`GET /market/quote/{symbol}`)
- [ ] Market movers endpoint

### Frontend
- [ ] Dashboard page — market overview, movers, heatmap
- [ ] Watchlist page — create list, add/remove symbols
- [ ] Live price component using Socket.IO client
- [ ] Recharts candlestick/line chart integrated
- [ ] WebSocket hook (`useWebSocket`) with auto-reconnect
- [ ] Skeleton loaders and error states

### Testing
- [ ] WebSocket broadcast integration test
- [ ] Watchlist CRUD route tests
- [ ] `useWebSocket` hook unit test with MSW

### Deliverable
User can watch live NSE prices update in real time with charts.

---

## Phase 3 — Smart Alert Engine (Week 5)

> Platform becomes useful. Traders get notified.

### Backend
- [ ] Alert CRUD endpoints
- [ ] Alert condition evaluator service (price, RSI, volume spike)
- [ ] Celery worker — subscribes to Redis tick channel, evaluates rules
- [ ] Notification Service — Telegram and email dispatch
- [ ] Alert history tracking (triggered_at, status update)
- [ ] In-app notification push via WebSocket

### Frontend
- [ ] Alerts page — list, create, pause, delete alerts
- [ ] Alert condition builder UI (dropdown + threshold input)
- [ ] In-app notification bell with unread count
- [ ] Toast notification on alert fire

### Testing
- [ ] Alert condition unit tests (all condition types)
- [ ] Celery task integration test with fakeredis
- [ ] E2E: create alert → tick fires → notification received

### Deliverable
User sets "RELIANCE > ₹3000" and gets a Telegram message + in-app toast.

---

## Phase 4 — AI Features (Week 6–7)

> Platform becomes intelligent. This is the differentiator.

### Backend
- [ ] Technical indicators endpoint (RSI, MACD, EMA, Bollinger, VWAP)
- [ ] Market summary generator (Phase 1: rule-based templates)
- [ ] FinBERT sentiment analysis on news headlines
- [ ] Trending stocks algorithm (volume × price change)
- [ ] Breakout detection (52-week high + volume ratio)
- [ ] AI Chat endpoint with LangChain agent + tool functions
- [ ] Indicators cached in Redis (1 min TTL)

### Frontend
- [ ] AI Insights page — daily summary, sentiment bars, trending stocks
- [ ] Technical indicator panel on stock detail page
- [ ] AI Chat interface (chat bubble UI, streaming response)
- [ ] Sector heatmap visualization

### Testing
- [ ] RSI/MACD unit tests with known historical data
- [ ] Sentiment pipeline integration test
- [ ] Chat endpoint test with mocked LLM response

### Deliverable
User asks "Is INFY bullish?" and gets an intelligent, data-backed answer.

---

## Phase 5 — Scalability & Polish (Week 8)

> Ship it. Make it production-ready.

### Backend
- [ ] Portfolio service (holdings, P&L, transactions)
- [ ] Pagination on all list endpoints
- [ ] Global exception handler with RFC 7807 error format
- [ ] Structured JSON logging with request IDs
- [ ] `pip-audit` security scan passing
- [ ] Coverage ≥ 80% enforced in CI

### Frontend
- [ ] Portfolio page — holdings table, P&L summary, allocation donut chart
- [ ] Responsive layout (mobile-first)
- [ ] Settings page — notification preferences, API key management
- [ ] Playwright E2E tests for critical flows
- [ ] Lighthouse score ≥ 90 performance

### DevOps
- [ ] GitHub Actions CI pipeline (test + build)
- [ ] Deploy frontend to Vercel
- [ ] Deploy backend to Railway
- [ ] Sentry error tracking integrated
- [ ] README updated with architecture diagram

### Deliverable
Publicly accessible, tested, monitored MVP ready for users.

---

## Feature Backlog (Post-MVP)

| Feature | Complexity | Value |
|---------|-----------|-------|
| Options chain analytics | High | High |
| Paper trading simulator | Medium | High |
| Strategy backtesting | High | High |
| Mobile app (React Native) | High | High |
| Multi-broker support | Medium | Medium |
| Social watchlists (share) | Low | Medium |
| Earnings calendar | Low | High |
| IPO tracker | Low | Medium |
