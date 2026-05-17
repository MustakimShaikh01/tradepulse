import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, ARRAY, func, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.core.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id      = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    symbol       = Column(String(20), nullable=False)
    condition    = Column(String(50), nullable=False)   # price_above | rsi_below | ema_cross | volume_spike
    params       = Column(JSONB, nullable=False)        # {"threshold": 3000}
    channels     = Column(ARRAY(String), default=["in_app"])
    status       = Column(String(20), default="active") # active | triggered | paused
    triggered_at = Column(DateTime(timezone=True), nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index("idx_alerts_symbol_status", "symbol", "status"),
    )
