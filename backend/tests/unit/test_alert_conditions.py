import pytest
from app.services.alert_evaluator import evaluate_condition


# ── price_above ────────────────────────────────────────────────────────
def test_price_above_triggered():
    assert evaluate_condition("price_above", {"threshold": 3000}, 3005.0) is True

def test_price_above_not_triggered():
    assert evaluate_condition("price_above", {"threshold": 3000}, 2995.0) is False

def test_price_above_exact_boundary():
    # Strictly greater than — exact match should NOT trigger
    assert evaluate_condition("price_above", {"threshold": 3000}, 3000.0) is False


# ── price_below ────────────────────────────────────────────────────────
def test_price_below_triggered():
    assert evaluate_condition("price_below", {"threshold": 1500}, 1490.0) is True

def test_price_below_not_triggered():
    assert evaluate_condition("price_below", {"threshold": 1500}, 1510.0) is False


# ── rsi_below ──────────────────────────────────────────────────────────
def test_rsi_below_triggered():
    assert evaluate_condition("rsi_below", {"value": 30}, 3000, rsi=28.5) is True

def test_rsi_below_not_triggered():
    assert evaluate_condition("rsi_below", {"value": 30}, 3000, rsi=35.0) is False

def test_rsi_below_missing_kwarg():
    # No rsi kwarg passed — should not raise, return False
    assert evaluate_condition("rsi_below", {"value": 30}, 3000) is False


# ── volume_spike ───────────────────────────────────────────────────────
def test_volume_spike_triggered():
    result = evaluate_condition(
        "volume_spike", {"multiplier": 3.0}, 3000,
        volume=9_000_000, avg_volume=2_000_000
    )
    assert result is True

def test_volume_spike_not_triggered():
    result = evaluate_condition(
        "volume_spike", {"multiplier": 3.0}, 3000,
        volume=4_000_000, avg_volume=2_000_000
    )
    assert result is False


# ── unknown condition ──────────────────────────────────────────────────
def test_unknown_condition_returns_false():
    assert evaluate_condition("unknown_condition", {}, 1000) is False
