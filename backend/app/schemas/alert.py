import re
from pydantic import BaseModel, field_validator
from uuid import UUID
from datetime import datetime
from typing import Any, List

SYMBOL_RE = re.compile(r"^[A-Z0-9\-]{1,20}$")
VALID_CONDITIONS = {"price_above", "price_below", "rsi_above", "rsi_below", "ema_cross", "volume_spike"}
VALID_CHANNELS = {"in_app", "telegram", "email"}


class AlertCreate(BaseModel):
    symbol: str
    condition: str
    params: dict[str, Any]
    channels: List[str] = ["in_app"]

    @field_validator("symbol")
    @classmethod
    def valid_symbol(cls, v: str) -> str:
        v = v.upper()
        if not SYMBOL_RE.match(v):
            raise ValueError("Invalid stock symbol format")
        return v

    @field_validator("condition")
    @classmethod
    def valid_condition(cls, v: str) -> str:
        if v not in VALID_CONDITIONS:
            raise ValueError(f"condition must be one of {VALID_CONDITIONS}")
        return v

    @field_validator("channels")
    @classmethod
    def valid_channels(cls, v: List[str]) -> List[str]:
        for ch in v:
            if ch not in VALID_CHANNELS:
                raise ValueError(f"channel '{ch}' is not supported")
        return v


class AlertPatch(BaseModel):
    status: str | None = None

    @field_validator("status")
    @classmethod
    def valid_status(cls, v: str | None) -> str | None:
        if v and v not in {"active", "paused"}:
            raise ValueError("status must be 'active' or 'paused'")
        return v


class AlertOut(BaseModel):
    id: UUID
    symbol: str
    condition: str
    params: dict
    channels: List[str]
    status: str
    triggered_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}
