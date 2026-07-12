import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.ohlcv import OHLCV
from app.models.user import User
from app.services.data_ingestion import fetch_delta_products
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# Simple in-memory cache for pairs (refreshed on request if stale)
_pairs_cache: dict[str, dict] = {}


@router.get("/pairs")
async def get_pairs(
    exchange: str = Query(default="delta_exchange"),
    current_user: User = Depends(get_current_user),
):
    """Fetch available trading pairs from exchange. Cached in memory."""
    if exchange == "delta_exchange":
        cache_key = "delta_exchange_pairs"
        if cache_key in _pairs_cache:
            return _pairs_cache[cache_key]

        try:
            products = await fetch_delta_products()
            result = {
                "exchange": exchange,
                "pairs": [p["symbol"] for p in products],
                "products": products,
            }
            _pairs_cache[cache_key] = result
            return result
        except Exception as e:
            logger.error(f"Failed to fetch pairs from Delta Exchange: {e}")
            # Return fallback static list
            return {
                "exchange": exchange,
                "pairs": ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT"],
                "products": [],
                "error": "Using cached fallback data",
            }

    if exchange == "coindcx":
        cache_key = "coindcx_pairs"
        if cache_key in _pairs_cache:
            return _pairs_cache[cache_key]

        try:
            from app.services.exchange.coindcx_client import CoinDCXClient
            client = CoinDCXClient()
            pairs = await client.get_pairs()
            result = {
                "exchange": exchange,
                "pairs": pairs,
                "products": [],
            }
            _pairs_cache[cache_key] = result
            return result
        except Exception as e:
            logger.error(f"Failed to fetch pairs from CoinDCX: {e}")
            return {
                "exchange": exchange,
                "pairs": ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT", "MATICUSDT"],
                "products": [],
                "error": "Using fallback data",
            }

    raise HTTPException(status_code=400, detail=f"Unsupported exchange: {exchange}")


@router.get("/ohlcv")
async def get_ohlcv(
    exchange: str = Query(default="delta_exchange"),
    pair: str = Query(...),
    timeframe: str = Query(default="1h"),
    from_time: datetime = Query(alias="from"),
    to_time: datetime = Query(alias="to"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch OHLCV data from the database."""
    result = await db.execute(
        select(OHLCV)
        .where(
            OHLCV.exchange == exchange,
            OHLCV.trading_pair == pair,
            OHLCV.timeframe == timeframe,
            OHLCV.open_time >= from_time,
            OHLCV.open_time <= to_time,
        )
        .order_by(OHLCV.open_time)
    )
    rows = result.scalars().all()

    return {
        "exchange": exchange,
        "pair": pair,
        "timeframe": timeframe,
        "count": len(rows),
        "data": [
            {
                "time": int(row.open_time.timestamp()),
                "open": float(row.open),
                "high": float(row.high),
                "low": float(row.low),
                "close": float(row.close),
                "volume": float(row.volume),
            }
            for row in rows
        ],
    }


@router.get("/ohlcv/status")
async def get_ohlcv_status(
    exchange: str = Query(default="delta_exchange"),
    pair: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check what data is available for a given pair."""
    result = await db.execute(
        select(
            OHLCV.timeframe,
            func.count().label("count"),
            func.min(OHLCV.open_time).label("earliest"),
            func.max(OHLCV.open_time).label("latest"),
        )
        .where(OHLCV.exchange == exchange, OHLCV.trading_pair == pair)
        .group_by(OHLCV.timeframe)
    )
    rows = result.all()

    return {
        "exchange": exchange,
        "pair": pair,
        "timeframes": [
            {
                "timeframe": row.timeframe,
                "count": row.count,
                "earliest": row.earliest.isoformat() if row.earliest else None,
                "latest": row.latest.isoformat() if row.latest else None,
            }
            for row in rows
        ],
    }


@router.post("/backfill")
async def trigger_backfill(
    pair: str = Query(...),
    exchange: str = Query(default="delta_exchange"),
    days_back: int = Query(default=30, ge=1, le=730),
    timeframes: str = Query(default="1h,1d"),
    start_date: str | None = Query(default=None, description="ISO date e.g. 2024-01-01"),
    end_date: str | None = Query(default=None, description="ISO date e.g. 2024-12-31"),
    current_user: User = Depends(get_current_user),
):
    """Trigger a background backfill of historical data for a pair.

    Use start_date + end_date for an explicit date range (e.g. full year 2024).
    Otherwise days_back from today is used.
    """
    from app.tasks.ingest import backfill_history

    tf_list = [t.strip() for t in timeframes.split(",")]
    valid_tfs = ["1m", "5m", "15m", "30m", "1h", "4h", "1d"]
    for tf in tf_list:
        if tf not in valid_tfs:
            raise HTTPException(status_code=400, detail=f"Invalid timeframe: {tf}. Valid: {valid_tfs}")

    # Validate date range if provided
    if bool(start_date) != bool(end_date):
        raise HTTPException(status_code=400, detail="Provide both start_date and end_date, or neither.")

    task = backfill_history.delay(pair, exchange, tf_list, days_back, start_date, end_date)

    date_range = f"{start_date} to {end_date}" if start_date else f"{days_back} days back"
    return {
        "message": f"Backfill started for {pair} on {exchange} ({date_range})",
        "task_id": task.id,
        "pair": pair,
        "timeframes": tf_list,
        "days_back": days_back,
        "start_date": start_date,
        "end_date": end_date,
    }


@router.get("/backfill/status/{task_id}")
async def backfill_status(
    task_id: str,
    current_user: User = Depends(get_current_user),
):
    """Check the status of a backfill task."""
    from app.tasks import celery_app

    result = celery_app.AsyncResult(task_id)
    response = {
        "task_id": task_id,
        "status": result.status,
    }
    if result.ready():
        if result.successful():
            response["result"] = result.result
        else:
            response["error"] = str(result.result)

    return response
