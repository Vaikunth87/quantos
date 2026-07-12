import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, BigInteger, Index
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class OHLCV(Base):
    __tablename__ = "ohlcv"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String, nullable=False)
    exchange = Column(String, nullable=False)
    timeframe = Column(String, nullable=False)
    open = Column(Float, nullable=False)
    high = Column(Float, nullable=False)
    low = Column(Float, nullable=False)
    close = Column(Float, nullable=False)
    volume = Column(Float, nullable=False)
    trades = Column(BigInteger, nullable=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)

    __table_args__ = (
        Index("ix_ohlcv_symbol_exchange_timeframe_ts", "symbol", "exchange", "timeframe", "timestamp", unique=True),
    )
