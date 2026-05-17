# DevOps & Deployment

---

## Local Development

### Docker Compose Stack

```yaml
# docker/docker-compose.yml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: tradepulse
      POSTGRES_USER: tp_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  api:
    build: ../backend
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    env_file: ../.env
    ports:
      - "8000:8000"
    depends_on:
      - postgres
      - redis

  celery:
    build: ../backend
    command: celery -A app.workers.celery_app worker --loglevel=info
    env_file: ../.env
    depends_on:
      - redis
      - postgres

  nginx:
    image: nginx:alpine
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf
    ports:
      - "80:80"
    depends_on:
      - api

volumes:
  postgres_data:
```

### Start everything

```bash
docker compose -f docker/docker-compose.yml up -d
cd frontend && pnpm dev
```

---

## Environment Variables

```bash
# .env.example — copy to .env and fill in values

# Database
DATABASE_URL=postgresql+asyncpg://tp_user:password@localhost:5432/tradepulse

# Redis
REDIS_URL=redis://localhost:6379/0

# Auth
SECRET_KEY=change-me-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# Broker APIs
FYERS_APP_ID=your_app_id
FYERS_SECRET_KEY=your_secret
ANGEL_API_KEY=your_key
ANGEL_CLIENT_ID=your_id

# AI
OPENAI_API_KEY=sk-...
OLLAMA_BASE_URL=http://localhost:11434

# Notifications
TELEGRAM_BOT_TOKEN=bot_token
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=alerts@yourdomain.com
SMTP_PASSWORD=app_password
```

---

## CI/CD — GitHub Actions

### Pipeline: `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: tradepulse_test
          POSTGRES_USER: tp_user
          POSTGRES_PASSWORD: testpass
        options: >-
          --health-cmd pg_isready --health-interval 10s
      redis:
        image: redis:7
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r backend/requirements.txt
      - run: pytest backend/tests/ --cov=app --cov-fail-under=80
        env:
          DATABASE_URL: postgresql+asyncpg://tp_user:testpass@localhost:5432/tradepulse_test
          REDIS_URL: redis://localhost:6379/0
          SECRET_KEY: ci-secret-key

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: corepack enable && pnpm install --frozen-lockfile
        working-directory: frontend
      - run: pnpm vitest run --coverage
        working-directory: frontend
      - run: pnpm build
        working-directory: frontend
```

---

## Deployment

### Frontend → Vercel

```bash
# Install Vercel CLI
pnpm add -g vercel

# Deploy
cd frontend && vercel --prod
```

Vercel auto-detects Vite. Set environment variables in Vercel dashboard:
- `VITE_API_URL=https://api.tradepulse.ai`
- `VITE_WS_URL=wss://api.tradepulse.ai`

---

### Backend → Railway (MVP)

```bash
# Install Railway CLI
npm install -g @railway/cli

railway login
railway init
railway up
```

Railway auto-detects the Dockerfile. Add environment variables in Railway dashboard. Provision PostgreSQL and Redis as Railway plugins.

---

### Production — Nginx Config

```nginx
# docker/nginx.conf
server {
    listen 80;
    server_name api.tradepulse.ai;

    location / {
        proxy_pass http://api:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## Production Scale Path

| Stage | Change |
|-------|--------|
| 1K users | Increase Celery workers to 4 |
| 10K users | Separate DB read replica |
| 50K users | Kafka replacing Redis Pub/Sub |
| 100K+ users | Kubernetes + AWS ECS + ElastiCache |

### Monitoring Stack (add in Phase 5)

| Tool | Purpose |
|------|---------|
| Prometheus | Metrics collection |
| Grafana | Dashboard |
| Sentry | Error tracking |
| Loki | Log aggregation |
| Uptime Robot | Uptime alerts |
