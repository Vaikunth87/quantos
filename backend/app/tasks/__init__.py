from celery import Celery

from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "algogain",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    beat_schedule={
        "fetch-1h-candles": {
            "task": "ingest.fetch_latest_candles",
            "schedule": 3600.0,
            "args": ("1h",),
        },
        "fetch-1d-candles": {
            "task": "ingest.fetch_latest_candles",
            "schedule": 86400.0,
            "args": ("1d",),
        },
    },
)

# Explicitly import task modules so they register with celery_app
import app.tasks.ingest  # noqa: F401, E402
import app.tasks.backtest  # noqa: F401, E402
