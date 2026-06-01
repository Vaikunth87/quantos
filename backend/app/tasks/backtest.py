"""Celery task for running backtests."""

import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.config import get_settings
from app.models.backtest import Backtest
from app.models.strategy import Strategy
from app.services.backtest_runner import load_ohlcv_dataframe, run_backtest_sync
from app.tasks import celery_app

settings = get_settings()
logger = logging.getLogger(__name__)


def _run_async(coro):
    """Run async coroutine in a new event loop (for Celery sync workers)."""
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


@celery_app.task(name="run_backtest", bind=True, max_retries=0)
def run_backtest(self, backtest_id: str):
    """Execute a backtest job."""
    logger.info(f"Starting backtest {backtest_id}")

    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async def _execute():
        async with session_factory() as db:
            # Load backtest record
            result = await db.execute(
                select(Backtest).where(Backtest.id == backtest_id)
            )
            backtest = result.scalar_one_or_none()
            if backtest is None:
                logger.error(f"Backtest {backtest_id} not found")
                return

            # Load strategy
            result = await db.execute(
                select(Strategy).where(Strategy.id == backtest.strategy_id)
            )
            strategy = result.scalar_one_or_none()
            if strategy is None:
                backtest.status = "failed"
                backtest.error_message = "Strategy not found"
                await db.commit()
                return

            # Mark as running
            backtest.status = "running"
            backtest.started_at = datetime.now(timezone.utc)
            await db.commit()

            try:
                config = backtest.config
                start_date = datetime.fromisoformat(config["start_date"])
                end_date = datetime.fromisoformat(config["end_date"])
                initial_capital = config.get("initial_capital", 10000)
                commission = config.get("commission", 0.001)
                timeframe = config.get("timeframe", "1h")

                # Load OHLCV data
                df = await load_ohlcv_dataframe(
                    trading_pair=strategy.trading_pair,
                    timeframe=timeframe,
                    start_date=start_date,
                    end_date=end_date,
                )

                logger.info(f"Loaded {len(df)} bars for backtest {backtest_id}")

                # Run backtest (synchronous Backtrader)
                bt_results = run_backtest_sync(
                    df=df,
                    strategy_type=strategy.strategy_type,
                    strategy_config=strategy.config,
                    initial_capital=initial_capital,
                    commission=commission,
                )

                # Save results
                backtest.status = "completed"
                backtest.results = bt_results["results"]
                backtest.equity_curve = bt_results["equity_curve"]
                backtest.trade_log = bt_results["trade_log"]
                backtest.completed_at = datetime.now(timezone.utc)
                await db.commit()

                logger.info(
                    f"Backtest {backtest_id} completed: "
                    f"return={bt_results['results']['total_return_pct']}%, "
                    f"trades={bt_results['results']['total_trades']}"
                )

            except Exception as e:
                logger.error(f"Backtest {backtest_id} failed: {e}")
                backtest.status = "failed"
                backtest.error_message = str(e)
                backtest.completed_at = datetime.now(timezone.utc)
                await db.commit()

        await engine.dispose()

    _run_async(_execute())
