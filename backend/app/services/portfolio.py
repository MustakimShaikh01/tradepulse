"""
Portfolio P&L calculator.
Pure functions — no DB dependency, easy to test.
"""
from decimal import Decimal


def calculate_pnl(avg_price: float, current_price: float, quantity: int) -> dict:
    """Returns pnl, pnl_pct, invested, and current_value."""
    invested = round(avg_price * quantity, 2)
    current  = round(current_price * quantity, 2)
    pnl      = round(current - invested, 2)
    pnl_pct  = round((pnl / invested) * 100, 2) if invested else 0.0
    return {
        "pnl":           pnl,
        "pnl_pct":       pnl_pct,
        "invested":      invested,
        "current_value": current,
    }


def aggregate_portfolio(holdings: list[dict]) -> dict:
    """
    holdings: list of dicts with keys avg_price, current_price, quantity
    Returns total invested, current value, and overall P&L.
    """
    total_invested = sum(h["avg_price"] * h["quantity"] for h in holdings)
    total_current  = sum(h["current_price"] * h["quantity"] for h in holdings)
    total_pnl      = round(total_current - total_invested, 2)
    total_pnl_pct  = round((total_pnl / total_invested) * 100, 2) if total_invested else 0.0
    return {
        "total_invested":  round(total_invested, 2),
        "current_value":   round(total_current, 2),
        "total_pnl":       total_pnl,
        "total_pnl_pct":   total_pnl_pct,
    }
