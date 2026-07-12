import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, JSON, Boolean, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class AlertType(str, enum.Enum):
    price = "price"
    pnl = "pnl"
    drawdown = "drawdown"
    volume = "volume"
    strategy = "strategy"
    risk = "risk"
    system = "system"


class AlertSeverity(str, enum.Enum):
    info = "info"
    warning = "warning"
    critical = "critical"


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    alert_type = Column(SAEnum(AlertType), nullable=False)
    severity = Column(SAEnum(AlertSeverity), default=AlertSeverity.info)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    symbol = Column(String, nullable=True)
    threshold = Column(Float, nullable=True)
    current_value = Column(Float, nullable=True)
    is_read = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    meta = Column(JSON, default=dict)
    triggered_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", back_populates="alerts")
