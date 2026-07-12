import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, JSON, Boolean
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class Trade(Base):
    __tablename__ = "trades"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=True)
    exchange_account_id = Column(UUID(as_uuid=True), ForeignKey("exchange_accounts.id"), nullable=True)
    exchange_trade_id = Column(String, nullable=True)
    symbol = Column(String, nullable=False)
    exchange = Column(String, nullable=False)
    asset_class = Column(String, default="crypto")
    side = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    commission = Column(Float, default=0.0)
    commission_asset = Column(String, nullable=True)
    realized_pnl = Column(Float, default=0.0)
    is_paper = Column(Boolean, default=True)
    meta = Column(JSON, default=dict)
    executed_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
