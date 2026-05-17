"""
Technical indicators computed with pandas-ta.
All functions are stateless — pass a list of closes (and other OHLCV as needed).
Results are floats rounded to 2 decimal places.
"""
import pandas as pd
import pandas_ta as ta


def compute_rsi(closes: list[float], period: int = 14) -> float:
    s = pd.Series(closes)
    result = ta.rsi(s, length=period)
    return round(float(result.iloc[-1]), 2)


def compute_macd(closes: list[float]) -> dict:
    s = pd.Series(closes)
    result = ta.macd(s)
    return {
        "macd":   round(float(result["MACD_12_26_9"].iloc[-1]), 2),
        "signal": round(float(result["MACDs_12_26_9"].iloc[-1]), 2),
        "hist":   round(float(result["MACDh_12_26_9"].iloc[-1]), 2),
    }


def compute_ema(closes: list[float], period: int) -> float:
    s = pd.Series(closes)
    return round(float(ta.ema(s, length=period).iloc[-1]), 2)


def compute_sma(closes: list[float], period: int) -> float:
    s = pd.Series(closes)
    return round(float(ta.sma(s, length=period).iloc[-1]), 2)


def compute_bollinger(closes: list[float]) -> dict:
    s = pd.Series(closes)
    result = ta.bbands(s)
    return {
        "upper":  round(float(result["BBU_5_2.0"].iloc[-1]), 2),
        "middle": round(float(result["BBM_5_2.0"].iloc[-1]), 2),
        "lower":  round(float(result["BBL_5_2.0"].iloc[-1]), 2),
    }


def compute_vwap(highs: list, lows: list, closes: list, volumes: list) -> float:
    df = pd.DataFrame({"high": highs, "low": lows, "close": closes, "volume": volumes})
    result = ta.vwap(df["high"], df["low"], df["close"], df["volume"])
    return round(float(result.iloc[-1]), 2)
