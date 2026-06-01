import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class StrategyStatus(str, enum.Enum):
    stopped = "stopped"
    running = "running"
    paused = "paused"
    error = "error"


class StrategyEngine(str, enum.Enum):
    custom = "custom"
    hummingbot = "hummingbot"
    freqtrade = "freqtrade"
    lean = "lean"
    jesse = "jesse"
    hft = "hft"


class AssetClass(str, enum.Enum):
    crypto = "crypto"
    equity = "equity"
    forex = "forex"
    futures = "futures"
    options = "options"
    bonds = "bonds"
    prediction = "prediction"


class Strategy(Base):
    __tablename__ = "strategies"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text)
    strategy_type = Column(String, nullable=False)
    engine = Column(SAEnum(StrategyEngine), default=StrategyEngine.custom)
    asset_class = Column(SAEnum(AssetClass), default=AssetClass.crypto)
    symbol = Column(String, nullable=False)
    exchange = Column(String, nullable=False)
    config = Column(JSON, default=dict)
    status = Column(SAEnum(StrategyStatus), default=StrategyStatus.stopped)
    is_paper = Column(Boolean, default=True)
    script_path = Column(String, nullable=True)
    tags = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="strategies")
    backtests = relationship("Backtest", back_populates="strategy")
    orders = relationship("Order", back_populates="strategy")
