# TDD Strategy

Testing is first-class. Every feature ships with tests. The goal is confident refactoring and zero regressions.

---

## Philosophy

> Write the test first. Then write the minimum code to make it pass. Then refactor.

We follow the **Red → Green → Refactor** cycle strictly for business logic. Integration tests are written alongside the feature, not after.

---

## Backend Testing

### Stack

| Tool | Purpose |
|------|---------|
| `pytest` | Test runner |
| `pytest-asyncio` | Async FastAPI route testing |
| `httpx` | Async HTTP client for API tests |
| `factory-boy` | Test data factories |
| `pytest-cov` | Coverage reporting |
| `freezegun` | Mock datetime for time-based logic |
| `fakeredis` | In-memory Redis for unit tests |

### Test Structure

```
tests/
├── conftest.py           # Shared fixtures: db, client, test user
├── factories.py          # factory-boy model factories
├── unit/
│   ├── test_indicators.py
│   ├── test_alert_conditions.py
│   └── test_portfolio_pnl.py
├── integration/
│   ├── test_auth_routes.py
│   ├── test_watchlist_routes.py
│   ├── test_alert_routes.py
│   └── test_portfolio_routes.py
├── websocket/
│   └── test_tick_broadcast.py
└── e2e/
    └── test_alert_trigger_flow.py
```

---

### Unit Test Examples

#### Indicator calculation

```python
# tests/unit/test_indicators.py
from app.ai.indicators import compute_rsi

def test_rsi_oversold():
    # 14 periods of declining prices → RSI should be < 30
    closes = [100 - i for i in range(15)]
    assert compute_rsi(closes) < 30

def test_rsi_neutral_range():
    closes = [100 + (i % 5 - 2) for i in range(20)]
    rsi = compute_rsi(closes)
    assert 30 <= rsi <= 70
```

#### Alert condition evaluation

```python
# tests/unit/test_alert_conditions.py
from app.services.alert_evaluator import evaluate_condition

def test_price_above_triggered():
    result = evaluate_condition(
        condition="price_above",
        params={"threshold": 3000},
        current_price=3005.0
    )
    assert result is True

def test_price_above_not_triggered():
    result = evaluate_condition(
        condition="price_above",
        params={"threshold": 3000},
        current_price=2995.0
    )
    assert result is False
```

#### Portfolio P&L

```python
# tests/unit/test_portfolio_pnl.py
from app.services.portfolio import calculate_pnl

def test_positive_pnl():
    pnl = calculate_pnl(avg_price=2800, current_price=2987, quantity=10)
    assert pnl["pnl"] == 1870.0
    assert round(pnl["pnl_pct"], 2) == 6.68

def test_negative_pnl():
    pnl = calculate_pnl(avg_price=3000, current_price=2900, quantity=5)
    assert pnl["pnl"] == -500.0
```

---

### Integration Test Examples

```python
# tests/integration/test_auth_routes.py
import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_register_success(client: AsyncClient):
    response = await client.post("/v1/auth/register", json={
        "name": "Test User",
        "email": "test@example.com",
        "password": "SecurePass123!"
    })
    assert response.status_code == 201
    assert "access_token" in response.json()

@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    response = await client.post("/v1/auth/login", json={
        "email": "test@example.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401
```

---

### WebSocket Test Example

```python
# tests/websocket/test_tick_broadcast.py
import pytest
from fastapi.testclient import TestClient

def test_subscribe_receives_tick(test_app, fake_redis):
    with test_app.websocket_connect("/ws/test-user-id") as ws:
        ws.send_json({"action": "subscribe", "symbols": ["RELIANCE"]})

        # Simulate tick published to Redis
        fake_redis.publish("ticks:RELIANCE", '{"price": 2990, "symbol": "RELIANCE"}')

        data = ws.receive_json()
        assert data["type"] == "tick"
        assert data["symbol"] == "RELIANCE"
```

---

### End-to-End Test Example

```python
# tests/e2e/test_alert_trigger_flow.py

@pytest.mark.asyncio
async def test_alert_fires_on_price_cross(client, celery_worker, fake_redis):
    # 1. Create alert
    r = await client.post("/v1/alerts", json={
        "symbol": "RELIANCE", "condition": "price_above", "params": {"threshold": 3000}
    })
    alert_id = r.json()["id"]

    # 2. Simulate tick at 3005
    fake_redis.publish("ticks:RELIANCE", '{"price": 3005, "symbol": "RELIANCE"}')

    # 3. Wait for Celery task
    await asyncio.sleep(1)

    # 4. Verify alert status updated
    alert = await client.get(f"/v1/alerts/{alert_id}")
    assert alert.json()["status"] == "triggered"
```

---

## Frontend Testing

### Stack

| Tool | Purpose |
|------|---------|
| `Vitest` | Test runner (Vite-native) |
| `React Testing Library` | Component interaction |
| `MSW` (Mock Service Worker) | API mocking |
| `Playwright` | End-to-end browser tests |

### What to Test

| Layer | Tests |
|-------|-------|
| Components | Render, user interactions, conditional display |
| Hooks | `useWebSocket`, `usePortfolio` state transitions |
| Store | Zustand slice actions and state shape |
| Pages | Full page render with mocked API |
| E2E | Login → create alert → receive in-app notification |

### Component Test Example

```typescript
// features/alerts/__tests__/AlertForm.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { AlertForm } from '../AlertForm'

test('shows error when threshold is empty', async () => {
  render(<AlertForm />)
  fireEvent.click(screen.getByText('Create Alert'))
  expect(await screen.findByText(/threshold is required/i)).toBeInTheDocument()
})
```

---

## Coverage Targets

| Layer | Minimum |
|-------|---------|
| Business logic (services/) | 90% |
| API routes | 80% |
| WebSocket handlers | 70% |
| Frontend components | 75% |

Run coverage:

```bash
# Backend
pytest --cov=app --cov-report=html tests/

# Frontend
pnpm vitest run --coverage
```
