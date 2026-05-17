"""
Alert condition evaluator.
Called by Celery worker on every tick for active alerts.
"""
from typing import Any


def evaluate_condition(condition: str, params: dict[str, Any], current_price: float, **kwargs) -> bool:
    """
    Returns True if the alert condition is met.

    Supported conditions:
      price_above  : current_price > params["threshold"]
      price_below  : current_price < params["threshold"]
      rsi_above    : kwargs["rsi"] > params["value"]
      rsi_below    : kwargs["rsi"] < params["value"]
      volume_spike : kwargs["volume"] > kwargs["avg_volume"] * params["multiplier"]
      ema_cross    : kwargs["ema_fast"] crosses above/below kwargs["ema_slow"]
    """
    match condition:
        case "price_above":
            return current_price > float(params["threshold"])
        case "price_below":
            return current_price < float(params["threshold"])
        case "rsi_above":
            rsi = kwargs.get("rsi")
            return rsi is not None and rsi > float(params["value"])
        case "rsi_below":
            rsi = kwargs.get("rsi")
            return rsi is not None and rsi < float(params["value"])
        case "volume_spike":
            volume = kwargs.get("volume", 0)
            avg_volume = kwargs.get("avg_volume", 1)
            return volume > avg_volume * float(params.get("multiplier", 2.0))
        case "ema_cross":
            # True when fast EMA is above slow EMA (bullish cross)
            ema_fast = kwargs.get("ema_fast")
            ema_slow = kwargs.get("ema_slow")
            return ema_fast is not None and ema_slow is not None and ema_fast > ema_slow
        case _:
            return False
