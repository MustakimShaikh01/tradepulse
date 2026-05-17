# TradePulse AI

> AI-powered trading intelligence platform for Indian markets (NSE/BSE)  
> Real-time data · Smart alerts · Portfolio tracking · AI insights

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-green.svg)](https://python.org)
[![React 18](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-teal.svg)](https://fastapi.tiangolo.com)

---

## What is TradePulse AI?

TradePulse AI is a production-grade, full-stack SaaS platform that gives retail traders in India the same intelligence layer that institutional desks have — live prices, smart rule-based alerts, technical indicators, and an AI assistant — all in one clean interface.

### Core Capabilities

| Area | What it does |
|------|-------------|
| **Live Market** | NSE/BSE tick streaming via WebSocket |
| **Portfolio** | Holdings, P&L, risk score |
| **Watchlists** | Custom lists with live price updates |
| **Alerts** | Price, RSI, EMA crossover, volume spike |
| **AI Insights** | Market summaries, sentiment, predictions |
| **Tech Indicators** | RSI, MACD, EMA, Bollinger Bands, VWAP |

---

## Documentation Index

| File | Purpose |
|------|---------|
| [`docs/architecture.md`](docs/architecture.md) | System design, services, data flow |
| [`docs/tech-stack.md`](docs/tech-stack.md) | Full stack decisions with rationale |
| [`docs/database.md`](docs/database.md) | Schema, ERD, migration strategy |
| [`docs/api.md`](docs/api.md) | REST + WebSocket API reference |
| [`docs/ai-features.md`](docs/ai-features.md) | AI/ML modules and phased rollout |
| [`docs/tdd-strategy.md`](docs/tdd-strategy.md) | Testing philosophy and examples |
| [`docs/devops.md`](docs/devops.md) | Docker, CI/CD, deployment |
| [`docs/roadmap.md`](docs/roadmap.md) | 8-week phased delivery plan |
| [`docs/security.md`](docs/security.md) | Auth, rate limiting, RBAC |

---

## Quick Start

### Prerequisites
- Docker & Docker Compose ≥ 24
- Node 20 + pnpm 9
- Python 3.12

### Run locally

```bash
# Clone
git clone https://github.com/your-org/tradepulse-ai.git
cd tradepulse-ai

# Environment
cp .env.example .env          # fill in API keys

# Start all services
docker compose up -d

# Frontend dev server
cd frontend && pnpm install && pnpm dev
```

App runs at `http://localhost:5173`  
API docs at `http://localhost:8000/docs`

---

## Project Layout

```
tradepulse-ai/
├── backend/          # FastAPI application
├── frontend/         # React + Vite SPA
├── docker/           # Compose files, Nginx config
├── docs/             # All documentation
├── .env.example
└── README.md
```

---


