import pytest
from app.services.indicators import compute_rsi, compute_macd, compute_ema, compute_bollinger

# 30 synthetic closes for stable indicator results
RISING = [100 + i for i in range(30)]
FALLING = [130 - i for i in range(30)]
FLAT = [100.0] * 30


# ── RSI ────────────────────────────────────────────────────────────────
def test_rsi_overbought_on_rising():
    rsi = compute_rsi(RISING)
    assert rsi > 70, f"Expected RSI > 70 on rising series, got {rsi}"

def test_rsi_oversold_on_falling():
    rsi = compute_rsi(FALLING)
    assert rsi < 30, f"Expected RSI < 30 on falling series, got {rsi}"

def test_rsi_neutral_on_flat():
    rsi = compute_rsi(FLAT)
    # Flat series → no change → RSI undefined, but pandas-ta returns NaN-safe value
    assert 0 <= rsi <= 100

def test_rsi_custom_period():
    rsi = compute_rsi(RISING, period=7)
    assert isinstance(rsi, float)


# ── MACD ───────────────────────────────────────────────────────────────
def test_macd_returns_expected_keys():
    # MACD needs at least 26 periods
    result = compute_macd(RISING)
    assert "macd" in result
    assert "signal" in result
    assert "hist" in result

def test_macd_positive_on_rising():
    result = compute_macd(RISING)
    assert result["macd"] > 0


# ── EMA ────────────────────────────────────────────────────────────────
def test_ema_9_less_than_ema_21_on_falling():
    ema9  = compute_ema(FALLING, 9)
    ema21 = compute_ema(FALLING, 21)
    assert ema9 < ema21  # fast EMA reacts faster to decline

def test_ema_is_float():
    assert isinstance(compute_ema(RISING, 9), float)


# ── Bollinger Bands ────────────────────────────────────────────────────
def test_bollinger_band_ordering():
    result = compute_bollinger(RISING)
    assert result["lower"] < result["middle"] < result["upper"]

def test_bollinger_returns_all_keys():
    result = compute_bollinger(RISING)
    assert {"upper", "middle", "lower"} == set(result.keys())
