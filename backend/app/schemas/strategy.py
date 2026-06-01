from uuid import UUID
from datetime import datetime

from pydantic import BaseModel


class StrategyCreate(BaseModel):
    name: str
    strategy_type: str  # 'market_making', 'grid', 'dca', 'custom_script'
    account_id: UUID
    trading_pair: str
    config: dict = {}
    is_paper: bool = True


class StrategyUpdate(BaseModel):
    name: str | None = None
    config: dict | None = None
    is_paper: bool | None = None


class StrategyResponse(BaseModel):
    id: UUID
    name: str
    strategy_type: str
    account_id: UUID
    trading_pair: str
    config: dict
    script_path: str | None
    status: str
    is_paper: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
