import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base


class ExchangeAccount(Base):
    __tablename__ = "exchange_accounts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    exchange = Column(String, nullable=False)       # binance, bybit, delta, etc.
    asset_class = Column(String, nullable=False)    # crypto, equity, forex, futures
    label = Column(String)
    api_key_encrypted = Column(String, nullable=False)
    api_secret_encrypted = Column(String, nullable=False)
    api_passphrase_encrypted = Column(String, nullable=True)
    is_testnet = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    extra_config = Column(JSON, default=dict)        # exchange-specific settings
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="exchange_accounts")
    orders = relationship("Order", back_populates="exchange_account")
    positions = relationship("Position", back_populates="exchange_account")
