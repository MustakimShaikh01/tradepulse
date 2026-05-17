from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.portfolio import Portfolio, Transaction
from app.services.portfolio import calculate_pnl, aggregate_portfolio

router = APIRouter()

# Mock current prices — replace with Redis cache lookup in Phase 2
MOCK_PRICES = {"RELIANCE": 2987.50, "INFY": 1452.30, "HDFCBANK": 1623.80, "TCS": 3812.00}


@router.get("/")
async def get_portfolio(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Portfolio).where(Portfolio.user_id == current_user.id))
    holdings = result.scalars().all()

    enriched = []
    for h in holdings:
        current_price = MOCK_PRICES.get(h.symbol, float(h.avg_price))
        pnl = calculate_pnl(float(h.avg_price), current_price, h.quantity)
        enriched.append({
            "symbol":        h.symbol,
            "quantity":      h.quantity,
            "avg_price":     float(h.avg_price),
            "current_price": current_price,
            **pnl,
        })

    summary = aggregate_portfolio([
        {"avg_price": float(h.avg_price), "current_price": MOCK_PRICES.get(h.symbol, float(h.avg_price)), "quantity": h.quantity}
        for h in holdings
    ])
    return {"holdings": enriched, **summary}


@router.post("/transactions", status_code=status.HTTP_201_CREATED)
async def add_transaction(
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    symbol   = payload["symbol"].upper()
    tx_type  = payload["type"].upper()
    quantity = int(payload["quantity"])
    price    = float(payload["price"])

    if tx_type not in ("BUY", "SELL"):
        raise HTTPException(status_code=400, detail="type must be BUY or SELL")

    # Record transaction
    tx = Transaction(
        user_id=current_user.id,
        symbol=symbol,
        type=tx_type,
        quantity=quantity,
        price=price,
        traded_at=datetime.fromisoformat(payload.get("traded_at", datetime.now(timezone.utc).isoformat())),
    )
    db.add(tx)

    # Update or create holding
    result = await db.execute(
        select(Portfolio).where(Portfolio.user_id == current_user.id, Portfolio.symbol == symbol)
    )
    holding = result.scalar_one_or_none()

    if tx_type == "BUY":
        if holding:
            total_qty   = holding.quantity + quantity
            holding.avg_price = (float(holding.avg_price) * holding.quantity + price * quantity) / total_qty
            holding.quantity  = total_qty
        else:
            db.add(Portfolio(user_id=current_user.id, symbol=symbol, quantity=quantity, avg_price=price))
    else:  # SELL
        if not holding or holding.quantity < quantity:
            raise HTTPException(status_code=400, detail="Insufficient holdings to sell")
        holding.quantity -= quantity
        if holding.quantity == 0:
            await db.delete(holding)

    await db.flush()
    return {"status": "recorded", "type": tx_type, "symbol": symbol, "quantity": quantity, "price": price}


@router.get("/transactions")
async def list_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction)
        .where(Transaction.user_id == current_user.id)
        .order_by(Transaction.traded_at.desc())
    )
    return result.scalars().all()
