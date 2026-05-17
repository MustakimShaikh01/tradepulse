# Database Design

## Engine

**PostgreSQL 16** — primary datastore for all relational data.  
**Redis 7** — ephemeral tick cache and Pub/Sub bus (not persisted long-term).

---

## Schema

### `users`

Stores authentication and profile data.

```sql
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    telegram_chat_id BIGINT,
    is_active     BOOLEAN DEFAULT TRUE,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `watchlists`

One user can have multiple named lists, each with many symbols.

```sql
CREATE TABLE watchlists (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE watchlist_items (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    watchlist_id UUID NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
    symbol       VARCHAR(20) NOT NULL,
    added_at     TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(watchlist_id, symbol)
);
```

---

### `alerts`

Flexible rule storage using JSONB for condition parameters.

```sql
CREATE TABLE alerts (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    symbol       VARCHAR(20) NOT NULL,
    condition    VARCHAR(50) NOT NULL,   -- 'price_above', 'rsi_below', 'ema_cross', 'volume_spike'
    params       JSONB NOT NULL,         -- {"threshold": 3000} or {"period": 14, "value": 30}
    channels     TEXT[] DEFAULT '{in_app}',  -- ['telegram','email','in_app']
    status       VARCHAR(20) DEFAULT 'active', -- active | triggered | paused
    triggered_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast rule evaluation per symbol
CREATE INDEX idx_alerts_symbol_status ON alerts(symbol, status);
```

**Example `params` values:**

| condition | params JSON |
|-----------|-------------|
| `price_above` | `{"threshold": 3000}` |
| `rsi_below` | `{"period": 14, "value": 30}` |
| `ema_cross` | `{"fast": 9, "slow": 21}` |
| `volume_spike` | `{"multiplier": 3.0}` |

---

### `portfolios`

One row per holding per user.

```sql
CREATE TABLE portfolios (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    symbol      VARCHAR(20) NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    avg_price   NUMERIC(12, 2) NOT NULL,
    exchange    VARCHAR(5) DEFAULT 'NSE',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, symbol)
);
```

---

### `transactions`

Immutable audit log for every buy/sell.

```sql
CREATE TABLE transactions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id),
    symbol      VARCHAR(20) NOT NULL,
    type        VARCHAR(4) NOT NULL CHECK (type IN ('BUY','SELL')),
    quantity    INTEGER NOT NULL,
    price       NUMERIC(12, 2) NOT NULL,
    traded_at   TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

### `stock_ticks`

Time-series tick data. Use **TimescaleDB** extension or partition by month for scale.

```sql
CREATE TABLE stock_ticks (
    id        BIGSERIAL,
    symbol    VARCHAR(20) NOT NULL,
    price     NUMERIC(12, 2) NOT NULL,
    volume    BIGINT,
    open      NUMERIC(12, 2),
    high      NUMERIC(12, 2),
    low       NUMERIC(12, 2),
    ts        TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (id, ts)
) PARTITION BY RANGE (ts);

CREATE INDEX idx_ticks_symbol_ts ON stock_ticks(symbol, ts DESC);
```

> **Note:** For MVP, skip partitioning. Add TimescaleDB after data exceeds ~10M rows.

---

## Entity Relationship

```
users
  ├── watchlists ──< watchlist_items
  ├── alerts
  ├── portfolios
  └── transactions
```

---

## Migration Strategy

- **Tool:** Alembic
- **Convention:** `YYYYMMDD_HHMMSS_short_description.py`
- Never edit a migration after it has run in any shared environment
- All schema changes via migration — no manual `ALTER TABLE` in production

```bash
# Create new migration
alembic revision --autogenerate -m "add_telegram_chat_id_to_users"

# Apply
alembic upgrade head

# Rollback one step
alembic downgrade -1
```
