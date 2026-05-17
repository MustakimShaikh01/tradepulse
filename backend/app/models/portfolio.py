import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Numeric, func, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class Portfolio(Base):
    __tablename__ = "portfolios"
    __table_args__ = (UniqueConstraint("user_id", "symbol"),)

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    symbol     = Column(String(20), nullable=False)
    quantity   = Column(Integer, nullable=False)
    avg_price  = Column(Numeric(12, 2), nullable=False)
    exchange   = Column(String(5), default="NSE")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Transaction(Base):
    __tablename__ = "transactions"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    symbol     = Column(String(20), nullable=False)
    type       = Column(String(4), nullable=False)   # BUY | SELL
    quantity   = Column(Integer, nullable=False)
    price      = Column(Numeric(12, 2), nullable=False)
    traded_at  = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
