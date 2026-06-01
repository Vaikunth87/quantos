from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.backtest import Backtest
from app.models.strategy import Strategy
from app.models.user import User
from app.schemas.backtest import BacktestCreate, BacktestResponse

router = APIRouter()


@router.post("", response_model=BacktestResponse, status_code=status.HTTP_201_CREATED)
async def create_backtest(
    data: BacktestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify strategy belongs to user
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == data.strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    backtest = Backtest(
        user_id=current_user.id,
        strategy_id=data.strategy_id,
        config=data.config,
    )
    db.add(backtest)
    await db.commit()
    await db.refresh(backtest)

    # Submit Celery task to run backtest
    from app.tasks.backtest import run_backtest
    run_backtest.delay(str(backtest.id))

    return backtest


@router.get("", response_model=list[BacktestResponse])
async def list_backtests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Backtest).where(Backtest.user_id == current_user.id).order_by(Backtest.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{backtest_id}", response_model=BacktestResponse)
async def get_backtest(
    backtest_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Backtest).where(
            Backtest.id == backtest_id,
            Backtest.user_id == current_user.id,
        )
    )
    backtest = result.scalar_one_or_none()
    if backtest is None:
        raise HTTPException(status_code=404, detail="Backtest not found")
    return backtest
