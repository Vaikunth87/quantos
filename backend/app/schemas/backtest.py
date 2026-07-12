from typing import Any
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel


class BacktestCreate(BaseModel):
    strategy_id: UUID
    config: dict  # date_range, initial_capital, commission, etc.


class BacktestResponse(BaseModel):
    id: UUID
    strategy_id: UUID
    status: str
    config: dict
    results: dict | None
    equity_curve: Any | None
    trade_log: Any | None
    started_at: datetime | None
    completed_at: datetime | None
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
