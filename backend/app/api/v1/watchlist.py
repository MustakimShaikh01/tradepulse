from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from uuid import UUID

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.watchlist import Watchlist, WatchlistItem

router = APIRouter()


@router.get("/")
async def list_watchlists(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all watchlists with their items eagerly loaded."""
    result = await db.execute(
        select(Watchlist)
        .where(Watchlist.user_id == current_user.id)
    )
    watchlists = result.scalars().all()
    return [
        {
            "id":    str(wl.id),
            "name":  wl.name,
            "items": [{"symbol": item.symbol} for item in wl.items],
        }
        for wl in watchlists
    ]


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_watchlist(
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wl = Watchlist(user_id=current_user.id, name=payload["name"])
    db.add(wl)
    await db.commit()
    await db.refresh(wl)
    return {"id": str(wl.id), "name": wl.name, "items": []}


@router.post("/{watchlist_id}/items", status_code=status.HTTP_201_CREATED)
async def add_item(
    watchlist_id: UUID,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wl = await db.get(Watchlist, watchlist_id)
    if not wl or wl.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Watchlist not found")

    symbol = payload.get("symbol", "").upper().strip()
    if not symbol:
        raise HTTPException(status_code=400, detail="Symbol required")

    # Check duplicate
    existing = await db.execute(
        select(WatchlistItem).where(
            WatchlistItem.watchlist_id == watchlist_id,
            WatchlistItem.symbol == symbol,
        )
    )
    if existing.scalar_one_or_none():
        return {"symbol": symbol, "note": "already exists"}

    item = WatchlistItem(watchlist_id=watchlist_id, symbol=symbol)
    db.add(item)
    await db.commit()
    return {"symbol": symbol}


@router.delete("/{watchlist_id}/items/{symbol}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_item(
    watchlist_id: UUID,
    symbol: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wl = await db.get(Watchlist, watchlist_id)
    if not wl or wl.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Watchlist not found")
    await db.execute(
        delete(WatchlistItem).where(
            WatchlistItem.watchlist_id == watchlist_id,
            WatchlistItem.symbol == symbol.upper(),
        )
    )
    await db.commit()


@router.delete("/{watchlist_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_watchlist(
    watchlist_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wl = await db.get(Watchlist, watchlist_id)
    if not wl or wl.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Watchlist not found")
    await db.delete(wl)
    await db.commit()
