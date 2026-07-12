import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, JSON, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class NewsItem(Base):
    __tablename__ = "news_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    summary = Column(Text, nullable=True)
    content = Column(Text, nullable=True)
    url = Column(String, nullable=True)
    source = Column(String, nullable=True)
    author = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    symbols = Column(JSON, default=list)
    categories = Column(JSON, default=list)
    sentiment_score = Column(Float, nullable=True)
    sentiment_label = Column(String, nullable=True)
    relevance_score = Column(Float, nullable=True)
    is_processed = Column(Boolean, default=False)
    published_at = Column(DateTime(timezone=True), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
