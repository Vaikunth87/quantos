"""Order log API — returns all persisted trades with their unique order IDs."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.strategy import Strategy
from app.models.trade import Trade
from app.models.user import User

router = APIRouter()


@router.get("")
async def list_orders(
    strategy_id: UUID | None = Query(default=None, description="Filter by strategy"),
    side: str | None = Query(default=None, description="buy or sell"),
    is_paper: bool | None = Query(default=None),
    order_id: str | None = Query(default=None, description="Search by order ID (partial match)"),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all persisted orders (trades) for the current user, newest first."""
    # Resolve strategy IDs owned by this user
    strat_result = await db.execute(
        select(Strategy.id, Strategy.name, Strategy.strategy_type).where(
            Strategy.user_id == current_user.id
        )
    )
    strat_rows = strat_result.all()
    user_strat_ids = {row[0] for row in strat_rows}
    strat_meta = {row[0]: {"name": row[1], "type": row[2]} for row in strat_rows}

    if not user_strat_ids:
        return {"orders": [], "count": 0}

    query = select(Trade).where(Trade.strategy_id.in_(user_strat_ids))

    if strategy_id:
        query = query.where(Trade.strategy_id == strategy_id)
    if side:
        query = query.where(Trade.side == side)
    if is_paper is not None:
        query = query.where(Trade.is_paper == is_paper)
    if order_id:
        query = query.where(Trade.order_id.ilike(f"%{order_id}%"))

    query = query.order_by(Trade.executed_at.desc()).limit(limit)
    result = await db.execute(query)
    trades = result.scalars().all()

    return {
        "orders": [
            {
                "id": str(t.id),
                "order_id": t.order_id or f"AG-??-{str(t.id)[:8].upper()}-00000",
                "strategy_id": str(t.strategy_id),
                "strategy_name": strat_meta.get(t.strategy_id, {}).get("name", ""),
                "strategy_type": strat_meta.get(t.strategy_id, {}).get("type", ""),
                "exchange": t.exchange,
                "trading_pair": t.trading_pair,
                "side": t.side,
                "price": float(t.price),
                "quantity": float(t.quantity),
                "notional": round(float(t.price) * float(t.quantity), 4),
                "fee": float(t.fee) if t.fee else None,
                "fee_currency": t.fee_currency,
                "is_paper": t.is_paper,
                "trade_type": t.trade_type,
                "executed_at": t.executed_at.isoformat(),
            }
            for t in trades
        ],
        "count": len(trades),
    }
