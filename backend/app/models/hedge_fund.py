import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, JSON, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base


class Fund(Base):
    __tablename__ = "funds"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    description = Column(Text)
    base_currency = Column(String, default="USD")
    inception_date = Column(DateTime(timezone=True))
    management_fee = Column(Float, default=2.0)    # % per year
    performance_fee = Column(Float, default=20.0)  # % of profits
    hurdle_rate = Column(Float, default=0.0)
    high_water_mark = Column(Float, default=0.0)
    aum = Column(Float, default=0.0)
    nav_per_share = Column(Float, default=100.0)
    total_shares = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    config = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    investors = relationship("Investor", back_populates="fund", cascade="all, delete-orphan")
    nav_snapshots = relationship("NAVSnapshot", back_populates="fund", cascade="all, delete-orphan")


class Investor(Base):
    __tablename__ = "investors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    fund_id = Column(UUID(as_uuid=True), ForeignKey("funds.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String)
    shares = Column(Float, default=0.0)
    invested_amount = Column(Float, default=0.0)
    current_value = Column(Float, default=0.0)
    is_accredited = Column(Boolean, default=False)
    joined_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    fund = relationship("Fund", back_populates="investors")


class NAVSnapshot(Base):
    __tablename__ = "nav_snapshots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    fund_id = Column(UUID(as_uuid=True), ForeignKey("funds.id"), nullable=False)
    nav_per_share = Column(Float, nullable=False)
    aum = Column(Float, nullable=False)
    total_return = Column(Float, default=0.0)
    ytd_return = Column(Float, default=0.0)
    volatility = Column(Float, nullable=True)
    sharpe = Column(Float, nullable=True)
    max_drawdown = Column(Float, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)

    fund = relationship("Fund", back_populates="nav_snapshots")
