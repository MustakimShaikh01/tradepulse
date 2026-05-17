from fastapi import APIRouter
import random
import math
from datetime import datetime, timedelta, timezone

router = APIRouter()

# ── 20+ NSE stocks with realistic prices ─────────────────────────────────────
MOCK_QUOTES = {
    "RELIANCE":   {"symbol": "RELIANCE",   "price": 2987.50, "change": -12.30, "change_pct": -0.41, "volume": 1240000, "high": 3005.00, "low": 2975.00, "open": 2999.80, "prev_close": 2999.80, "exchange": "NSE", "sector": "Energy",      "market_cap": 2021000, "pe": 28.4},
    "INFY":       {"symbol": "INFY",       "price": 1452.30, "change":  18.50, "change_pct":  1.29, "volume":  980000, "high": 1460.00, "low": 1435.00, "open": 1433.80, "prev_close": 1433.80, "exchange": "NSE", "sector": "IT",          "market_cap":  601000, "pe": 26.1},
    "HDFCBANK":   {"symbol": "HDFCBANK",   "price": 1623.80, "change": -22.10, "change_pct": -1.34, "volume": 1560000, "high": 1650.00, "low": 1615.00, "open": 1645.90, "prev_close": 1645.90, "exchange": "NSE", "sector": "Banking",     "market_cap": 1231000, "pe": 19.8},
    "TCS":        {"symbol": "TCS",        "price": 3812.00, "change":  42.00, "change_pct":  1.11, "volume":  450000, "high": 3830.00, "low": 3780.00, "open": 3770.00, "prev_close": 3770.00, "exchange": "NSE", "sector": "IT",          "market_cap": 1380000, "pe": 32.5},
    "TATAMOTORS": {"symbol": "TATAMOTORS", "price":  948.75, "change":  29.25, "change_pct":  3.18, "volume": 3200000, "high":  955.00, "low":  918.00, "open":  919.50, "prev_close":  919.50, "exchange": "NSE", "sector": "Auto",        "market_cap":  348000, "pe": 14.2},
    "WIPRO":      {"symbol": "WIPRO",      "price":  471.20, "change":   5.80, "change_pct":  1.24, "volume":  720000, "high":  475.00, "low":  465.00, "open":  465.40, "prev_close":  465.40, "exchange": "NSE", "sector": "IT",          "market_cap":  244000, "pe": 21.3},
    "ICICIBANK":  {"symbol": "ICICIBANK",  "price": 1089.60, "change":  13.40, "change_pct":  1.24, "volume": 1890000, "high": 1095.00, "low": 1072.00, "open": 1076.20, "prev_close": 1076.20, "exchange": "NSE", "sector": "Banking",     "market_cap":  765000, "pe": 17.6},
    "BAJFINANCE":{"symbol": "BAJFINANCE", "price": 7124.50, "change": -89.50, "change_pct": -1.24, "volume":  320000, "high": 7220.00, "low": 7100.00, "open": 7214.00, "prev_close": 7214.00, "exchange": "NSE", "sector": "Finance",     "market_cap":  429000, "pe": 38.1},
    "SUNPHARMA":  {"symbol": "SUNPHARMA",  "price": 1678.40, "change":  21.60, "change_pct":  1.30, "volume":  540000, "high": 1685.00, "low": 1654.00, "open": 1656.80, "prev_close": 1656.80, "exchange": "NSE", "sector": "Pharma",      "market_cap":  401000, "pe": 35.7},
    "HINDUNILVR": {"symbol": "HINDUNILVR", "price": 2398.75, "change":  -8.25, "change_pct": -0.34, "volume":  280000, "high": 2415.00, "low": 2385.00, "open": 2407.00, "prev_close": 2407.00, "exchange": "NSE", "sector": "FMCG",        "market_cap":  562000, "pe": 56.2},
    "AXISBANK":   {"symbol": "AXISBANK",   "price": 1087.30, "change":  -9.70, "change_pct": -0.88, "volume":  980000, "high": 1102.00, "low": 1081.00, "open": 1097.00, "prev_close": 1097.00, "exchange": "NSE", "sector": "Banking",     "market_cap":  334000, "pe": 15.9},
    "LT":         {"symbol": "LT",         "price": 3542.60, "change":  67.40, "change_pct":  1.94, "volume":  390000, "high": 3560.00, "low": 3475.00, "open": 3475.20, "prev_close": 3475.20, "exchange": "NSE", "sector": "Infra",       "market_cap":  486000, "pe": 32.8},
    "KOTAKBANK":  {"symbol": "KOTAKBANK",  "price": 1786.50, "change": -14.50, "change_pct": -0.81, "volume":  410000, "high": 1805.00, "low": 1778.00, "open": 1801.00, "prev_close": 1801.00, "exchange": "NSE", "sector": "Banking",     "market_cap":  355000, "pe": 20.4},
    "SBIN":       {"symbol": "SBIN",       "price":  812.35, "change":  12.65, "change_pct":  1.58, "volume": 5400000, "high":  818.00, "low":  799.00, "open":  799.70, "prev_close":  799.70, "exchange": "NSE", "sector": "Banking",     "market_cap":  725000, "pe": 11.2},
    "MARUTI":     {"symbol": "MARUTI",     "price":12456.00, "change": 156.00, "change_pct":  1.27, "volume":  125000, "high":12490.00, "low":12280.00, "open":12300.00, "prev_close":12300.00, "exchange": "NSE", "sector": "Auto",        "market_cap":  376000, "pe": 27.6},
    "ONGC":       {"symbol": "ONGC",       "price":  268.90, "change":  -3.10, "change_pct": -1.14, "volume": 4200000, "high":  273.00, "low":  266.00, "open":  272.00, "prev_close":  272.00, "exchange": "NSE", "sector": "Energy",      "market_cap":  338000, "pe": 7.8},
    "NTPC":       {"symbol": "NTPC",       "price":  361.45, "change":   4.55, "change_pct":  1.27, "volume": 3100000, "high":  364.00, "low":  356.00, "open":  356.90, "prev_close":  356.90, "exchange": "NSE", "sector": "Power",       "market_cap":  349000, "pe": 18.3},
    "POWERGRID":  {"symbol": "POWERGRID",  "price":  318.20, "change":   2.80, "change_pct":  0.89, "volume": 2100000, "high":  321.00, "low":  314.00, "open":  315.40, "prev_close":  315.40, "exchange": "NSE", "sector": "Power",       "market_cap":  296000, "pe": 17.1},
    "ADANIPORTS": {"symbol": "ADANIPORTS", "price": 1387.60, "change":  32.40, "change_pct":  2.39, "volume":  890000, "high": 1395.00, "low": 1352.00, "open": 1355.20, "prev_close": 1355.20, "exchange": "NSE", "sector": "Infra",       "market_cap":  300000, "pe": 22.7},
    "TATAPOWER":  {"symbol": "TATAPOWER",  "price":  421.15, "change":   8.85, "change_pct":  2.15, "volume": 2800000, "high":  425.00, "low":  411.00, "open":  412.30, "prev_close":  412.30, "exchange": "NSE", "sector": "Power",       "market_cap":  134000, "pe": 29.4},
    "IRCTC":      {"symbol": "IRCTC",      "price":  856.40, "change":  -6.60, "change_pct": -0.76, "volume":  650000, "high":  865.00, "low":  848.00, "open":  863.00, "prev_close":  863.00, "exchange": "NSE", "sector": "Travel",      "market_cap":   68000, "pe": 61.3},
    "ZOMATO":     {"symbol": "ZOMATO",     "price":  224.80, "change":   7.20, "change_pct":  3.31, "volume": 7200000, "high":  228.00, "low":  216.00, "open":  217.60, "prev_close":  217.60, "exchange": "NSE", "sector": "Consumer",    "market_cap":  198000, "pe": None},
    "PAYTM":      {"symbol": "PAYTM",      "price":  412.30, "change": -18.70, "change_pct": -4.34, "volume": 4100000, "high":  432.00, "low":  408.00, "open":  431.00, "prev_close":  431.00, "exchange": "NSE", "sector": "Fintech",     "market_cap":   26000, "pe": None},
    "VEDL":       {"symbol": "VEDL",       "price":  452.80, "change":  11.20, "change_pct":  2.54, "volume": 3900000, "high":  458.00, "low":  440.00, "open":  441.60, "prev_close":  441.60, "exchange": "NSE", "sector": "Metals",      "market_cap":  168000, "pe": 12.1},
    "TATA":       {"symbol": "TATA",       "price":  948.75, "change":  29.25, "change_pct":  3.18, "volume": 3200000, "high":  955.00, "low":  918.00, "open":  919.50, "prev_close":  919.50, "exchange": "NSE", "sector": "Conglomerate","market_cap":  348000, "pe": 14.2},
}


def _generate_candles(symbol: str, interval: str, limit: int) -> list:
    """Generate realistic random-walk OHLCV candles seeded by symbol."""
    q = MOCK_QUOTES.get(symbol.upper())
    base_price = q["price"] if q else 1000.0

    rng = random.Random(hash(symbol + interval))
    volatility = {"1m": 0.002, "5m": 0.004, "15m": 0.006, "1h": 0.010, "1d": 0.018}.get(interval, 0.015)

    now = datetime.now(timezone.utc)
    delta = {"1m": timedelta(minutes=1), "5m": timedelta(minutes=5), "15m": timedelta(minutes=15),
             "1h": timedelta(hours=1), "1d": timedelta(days=1)}.get(interval, timedelta(days=1))

    candles = []
    price = base_price * rng.uniform(0.85, 1.0)
    for i in range(limit):
        ts = now - delta * (limit - i)
        change = price * volatility * (rng.gauss(0, 1))
        open_p = price
        close_p = max(1.0, price + change)
        high_p  = max(open_p, close_p) * (1 + abs(rng.gauss(0, volatility * 0.4)))
        low_p   = min(open_p, close_p) * (1 - abs(rng.gauss(0, volatility * 0.4)))
        volume  = int(rng.uniform(200_000, 3_000_000))
        candles.append({
            "time":   int(ts.timestamp()),
            "open":   round(open_p, 2),
            "high":   round(high_p, 2),
            "low":    round(low_p, 2),
            "close":  round(close_p, 2),
            "volume": volume,
        })
        price = close_p
    return candles


def _compute_indicators(candles: list) -> dict:
    """Compute RSI-14, simple MA20, MA50, and MACD on the candle closes."""
    closes = [c["close"] for c in candles]
    if len(closes) < 15:
        return {}

    # RSI-14
    gains, losses = [], []
    for i in range(1, 15):
        diff = closes[-i] - closes[-i-1]
        (gains if diff > 0 else losses).append(abs(diff))
    avg_gain = sum(gains) / 14 if gains else 0
    avg_loss = sum(losses) / 14 if losses else 1e-9
    rs = avg_gain / avg_loss
    rsi = round(100 - 100 / (1 + rs), 2)

    # MA
    ma20 = round(sum(closes[-20:]) / min(20, len(closes)), 2) if len(closes) >= 20 else None
    ma50 = round(sum(closes[-50:]) / min(50, len(closes)), 2) if len(closes) >= 50 else None

    # MACD (EMA12 - EMA26)
    def ema(data, period):
        k = 2 / (period + 1)
        e = data[0]
        for v in data[1:]:
            e = v * k + e * (1 - k)
        return round(e, 2)

    macd = None
    if len(closes) >= 26:
        macd = round(ema(closes[-26:], 12) - ema(closes[-26:], 26), 2)

    # 52-week high/low (approximate from candles)
    highs  = [c["high"] for c in candles]
    lows   = [c["low"]  for c in candles]
    w52_hi = round(max(highs), 2)
    w52_lo = round(min(lows),  2)

    # Bollinger Bands (20-period, 2 std dev)
    bb_upper = bb_lower = bb_middle = None
    if len(closes) >= 20:
        window = closes[-20:]
        bb_middle = round(sum(window) / 20, 2)
        variance = sum((x - bb_middle) ** 2 for x in window) / 20
        std = variance ** 0.5
        bb_upper = round(bb_middle + 2 * std, 2)
        bb_lower = round(bb_middle - 2 * std, 2)

    return {"rsi": rsi, "ma20": ma20, "ma50": ma50, "macd": macd,
            "week52_high": w52_hi, "week52_low": w52_lo,
            "bb_upper": bb_upper, "bb_middle": bb_middle, "bb_lower": bb_lower}


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/quote/{symbol}")
async def get_quote(symbol: str):
    s = symbol.upper()
    if s not in MOCK_QUOTES:
        return {"symbol": s, "price": 0, "change": 0, "change_pct": 0, "volume": 0, "error": "Symbol not found"}
    return MOCK_QUOTES[s]


@router.get("/quotes")
async def get_all_quotes():
    """Return all available stock quotes."""
    return list(MOCK_QUOTES.values())


@router.get("/movers")
async def get_movers():
    quotes = sorted(MOCK_QUOTES.values(), key=lambda q: q["change_pct"], reverse=True)
    return {"gainers": quotes[:5], "losers": quotes[-5:][::-1]}


@router.get("/candles/{symbol}")
async def get_candles(symbol: str, interval: str = "1d", limit: int = 90):
    """Historical OHLCV candles with computed technical indicators."""
    s = symbol.upper()
    candles = _generate_candles(s, interval, limit)
    indicators = _compute_indicators(candles)
    quote = MOCK_QUOTES.get(s, {})
    return {
        "symbol":     s,
        "interval":   interval,
        "candles":    candles,
        "indicators": indicators,
        "meta":       {k: quote.get(k) for k in ("sector", "market_cap", "pe", "exchange")},
    }


@router.get("/search")
async def search_symbols(q: str = ""):
    """Symbol + name search across all available stocks."""
    term = q.upper().strip()
    if not term:
        return {"results": list(MOCK_QUOTES.values())}
    matches = [v for k, v in MOCK_QUOTES.items() if term in k]
    return {"results": matches}
