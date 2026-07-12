from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.encryption import decrypt_api_key
from app.models.strategy import Strategy
from app.models.exchange_account import ExchangeAccount
from app.models.user import User
from app.schemas.strategy import StrategyCreate, StrategyResponse, StrategyUpdate
from app.services.bot_manager import bot_manager

router = APIRouter()

STRATEGY_TEMPLATES = {
    "market_making": {
        "name": "Market Making",
        "description": "Provide liquidity by placing buy and sell orders around the mid-price",
        "default_config": {
            "bid_spread": 0.01,
            "ask_spread": 0.01,
            "order_amount": 0.01,
            "order_refresh_time": 30,
        },
    },
    "grid": {
        "name": "Grid Trading",
        "description": "Place buy and sell orders at predefined price levels",
        "default_config": {
            "upper_price": 0,
            "lower_price": 0,
            "grid_levels": 10,
            "order_amount": 0.01,
        },
    },
    "dca": {
        "name": "Dollar Cost Averaging",
        "description": "Buy fixed amounts at regular intervals",
        "default_config": {
            "order_amount": 0.001,
            "interval_seconds": 3600,
            "side": "buy",
        },
    },
    "supertrend": {
        "name": "Supertrend",
        "description": "Trend-following strategy using the Supertrend indicator (ATR-based)",
        "default_config": {
            "period": 10,
            "multiplier": 3.0,
            "order_amount": 0.01,
        },
    },
    "custom_script": {
        "name": "Custom Script",
        "description": "Upload a custom Python trading script",
        "default_config": {},
    },
}


@router.get("/templates")
async def get_strategy_templates():
    return STRATEGY_TEMPLATES


@router.get("/script-template")
async def download_script_template():
    """Download the custom strategy template .py file."""
    import os
    template_path = "/app/user_strategies/../scripts/strategy_template.py"
    # Try multiple paths since volume mounts may differ
    for path in ["/app/user_strategies/strategy_template.py", "/app/scripts/strategy_template.py", "scripts/strategy_template.py"]:
        if os.path.exists(path):
            return FileResponse(path, filename="strategy_template.py", media_type="text/x-python")
    # Fallback: return inline
    template = '''"""
Algogain Custom Strategy Template
"""

class MyStrategy:
    def __init__(self, ctx):
        self.ctx = ctx

    async def on_tick(self):
        price = await self.ctx.get_price()
        self.ctx.log(f"Tick {self.ctx.tick_count}: price={price:.2f}")
        # Add your trading logic here
        # await self.ctx.buy(0.001)        # market buy
        # await self.ctx.sell(0.001, 50000) # limit sell

    async def on_stop(self):
        pass
'''
    from fastapi.responses import Response
    return Response(
        content=template,
        media_type="text/x-python",
        headers={"Content-Disposition": "attachment; filename=strategy_template.py"},
    )


@router.post("", response_model=StrategyResponse, status_code=status.HTTP_201_CREATED)
async def create_strategy(
    data: StrategyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.strategy_type not in STRATEGY_TEMPLATES:
        raise HTTPException(status_code=400, detail=f"Invalid strategy type. Must be one of: {list(STRATEGY_TEMPLATES.keys())}")

    # Verify account belongs to user
    result = await db.execute(
        select(ExchangeAccount).where(
            ExchangeAccount.id == data.account_id,
            ExchangeAccount.user_id == current_user.id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Exchange account not found")

    strategy = Strategy(
        user_id=current_user.id,
        account_id=data.account_id,
        name=data.name,
        strategy_type=data.strategy_type,
        trading_pair=data.trading_pair,
        config=data.config or STRATEGY_TEMPLATES[data.strategy_type]["default_config"],
        is_paper=data.is_paper,
    )
    db.add(strategy)
    await db.commit()
    await db.refresh(strategy)
    return strategy


@router.get("", response_model=list[StrategyResponse])
async def list_strategies(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(Strategy.user_id == current_user.id)
    )
    return result.scalars().all()


@router.get("/{strategy_id}", response_model=StrategyResponse)
async def get_strategy(
    strategy_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return strategy


@router.put("/{strategy_id}", response_model=StrategyResponse)
async def update_strategy(
    strategy_id: UUID,
    data: StrategyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    if strategy.status == "running":
        raise HTTPException(status_code=400, detail="Cannot update a running strategy. Stop it first.")

    if data.name is not None:
        strategy.name = data.name
    if data.config is not None:
        strategy.config = data.config
    if data.is_paper is not None:
        strategy.is_paper = data.is_paper

    await db.commit()
    await db.refresh(strategy)
    return strategy


@router.delete("/{strategy_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_strategy(
    strategy_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    if strategy.status == "running":
        raise HTTPException(status_code=400, detail="Cannot delete a running strategy. Stop it first.")

    await db.delete(strategy)
    await db.commit()


@router.post("/{strategy_id}/start")
async def start_strategy(
    strategy_id: UUID,
    engine: str = "custom",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    if strategy.status == "running":
        raise HTTPException(status_code=400, detail="Strategy is already running")

    if strategy.strategy_type == "custom_script" and not strategy.script_path:
        raise HTTPException(status_code=400, detail="Upload a script file before starting a custom_script strategy")

    # Get exchange account credentials
    acct_result = await db.execute(
        select(ExchangeAccount).where(ExchangeAccount.id == strategy.account_id)
    )
    account = acct_result.scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=400, detail="Exchange account not found")

    api_key = decrypt_api_key(account.api_key_enc, current_user.id)
    api_secret = decrypt_api_key(account.api_secret_enc, current_user.id)

    if engine not in ("custom", "hummingbot"):
        raise HTTPException(status_code=400, detail="engine must be 'custom' or 'hummingbot'")

    try:
        instance = await bot_manager.start_strategy(
            strategy_id=strategy.id,
            strategy_type=strategy.strategy_type,
            symbol=strategy.trading_pair,
            config=strategy.config,
            api_key=api_key,
            api_secret=api_secret,
            is_paper=strategy.is_paper,
            script_path=strategy.script_path,
            exchange=account.exchange,
            engine=engine,
        )
        strategy.status = "running"
        await db.commit()
        return {"message": "Strategy started", "status": "running"}
    except Exception as e:
        strategy.status = "error"
        await db.commit()
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{strategy_id}/stop")
async def stop_strategy(
    strategy_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    if strategy.status not in ("running", "starting"):
        raise HTTPException(status_code=400, detail="Strategy is not running")

    await bot_manager.stop_strategy(strategy.id)
    strategy.status = "stopped"
    await db.commit()

    return {"message": "Strategy stopped", "status": "stopped"}


@router.post("/{strategy_id}/upload")
async def upload_script(
    strategy_id: UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    if strategy.strategy_type != "custom_script":
        raise HTTPException(status_code=400, detail="Script upload only for custom_script strategies")

    if not file.filename.endswith(".py"):
        raise HTTPException(status_code=400, detail="Only .py files are accepted")

    content = await file.read()
    content_str = content.decode()

    # Validate script with AST analysis
    from app.services.strategies.script_validator import validate_script, ScriptValidationError
    try:
        validate_script(content_str)
    except ScriptValidationError as e:
        raise HTTPException(status_code=400, detail=f"Script validation failed: {e}")

    # Save to user_strategies directory
    import os
    script_dir = f"/app/user_strategies/{current_user.id}"
    os.makedirs(script_dir, exist_ok=True)
    script_path = f"{script_dir}/{strategy.id}.py"

    with open(script_path, "wb") as f:
        f.write(content)

    strategy.script_path = script_path
    await db.commit()
    await db.refresh(strategy)

    return {"message": "Script uploaded successfully", "script_path": script_path}


@router.get("/{strategy_id}/live")
async def get_strategy_live_status(
    strategy_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get live status of a running strategy from the bot manager."""
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    strategy = result.scalar_one_or_none()
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    bot_status = bot_manager.get_status(strategy_id)
    trades = bot_manager.get_trades(strategy_id)

    return {
        "strategy_id": str(strategy_id),
        "db_status": strategy.status,
        "bot_status": bot_status,
        "recent_trades": trades[-20:] if trades else [],
        "total_trades": len(trades) if trades else 0,
    }


@router.get("/{strategy_id}/trades")
async def get_strategy_trades(
    strategy_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get trades for a strategy (from bot manager if running, else from DB)."""
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user.id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Strategy not found")

    # Get live trades from bot manager
    trades = bot_manager.get_trades(strategy_id)
    return {"trades": trades, "count": len(trades)}
