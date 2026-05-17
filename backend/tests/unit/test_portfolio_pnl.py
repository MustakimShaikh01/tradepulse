import pytest
from app.services.portfolio import calculate_pnl, aggregate_portfolio


# ── calculate_pnl ──────────────────────────────────────────────────────
def test_positive_pnl():
    result = calculate_pnl(avg_price=2800, current_price=2987, quantity=10)
    assert result["pnl"] == 1870.0
    assert result["pnl_pct"] == round((1870 / 28000) * 100, 2)
    assert result["invested"] == 28000.0
    assert result["current_value"] == 29870.0

def test_negative_pnl():
    result = calculate_pnl(avg_price=3000, current_price=2900, quantity=5)
    assert result["pnl"] == -500.0
    assert result["pnl_pct"] < 0

def test_zero_quantity_returns_zero():
    result = calculate_pnl(avg_price=1000, current_price=1100, quantity=0)
    assert result["pnl"] == 0.0
    assert result["invested"] == 0.0


# ── aggregate_portfolio ────────────────────────────────────────────────
def test_aggregate_mixed_portfolio():
    holdings = [
        {"avg_price": 1000, "current_price": 1100, "quantity": 5},  # +500
        {"avg_price": 500,  "current_price": 450,  "quantity": 10}, # -500
    ]
    result = aggregate_portfolio(holdings)
    assert result["total_pnl"] == 0.0
    assert result["total_invested"] == 10000.0

def test_aggregate_empty_portfolio():
    result = aggregate_portfolio([])
    assert result["total_pnl"] == 0.0
    assert result["total_pnl_pct"] == 0.0
