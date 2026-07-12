from uuid import UUID
from datetime import datetime

from pydantic import BaseModel


class AccountCreate(BaseModel):
    exchange: str  # 'delta_exchange'
    label: str | None = None
    api_key: str
    api_secret: str
    is_testnet: bool = True


class AccountResponse(BaseModel):
    id: UUID
    exchange: str
    label: str | None
    is_testnet: bool
    is_valid: bool
    permissions: dict | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AccountVerifyResponse(BaseModel):
    is_valid: bool
    balances: dict | None = None
    error: str | None = None
