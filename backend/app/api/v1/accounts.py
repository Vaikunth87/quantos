from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.encryption import decrypt_api_key, encrypt_api_key
from app.models.exchange_account import ExchangeAccount
from app.models.user import User
from app.schemas.account import AccountCreate, AccountResponse, AccountVerifyResponse
from app.services.exchange.base import get_exchange_client

router = APIRouter()


@router.post("", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_account(
    data: AccountCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    supported = ["delta_exchange", "coindcx"]
    if data.exchange not in supported:
        raise HTTPException(status_code=400, detail=f"Unsupported exchange. Supported: {supported}")

    account = ExchangeAccount(
        user_id=current_user.id,
        exchange=data.exchange,
        label=data.label,
        api_key_enc=encrypt_api_key(data.api_key, current_user.id),
        api_secret_enc=encrypt_api_key(data.api_secret, current_user.id),
        is_testnet=data.is_testnet,
    )
    db.add(account)
    await db.commit()
    await db.refresh(account)
    return account


@router.get("", response_model=list[AccountResponse])
async def list_accounts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExchangeAccount).where(ExchangeAccount.user_id == current_user.id)
    )
    return result.scalars().all()


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExchangeAccount).where(
            ExchangeAccount.id == account_id,
            ExchangeAccount.user_id == current_user.id,
        )
    )
    account = result.scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    await db.delete(account)
    await db.commit()


@router.post("/{account_id}/verify", response_model=AccountVerifyResponse)
async def verify_account(
    account_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExchangeAccount).where(
            ExchangeAccount.id == account_id,
            ExchangeAccount.user_id == current_user.id,
        )
    )
    account = result.scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    api_key = decrypt_api_key(account.api_key_enc, current_user.id)
    api_secret = decrypt_api_key(account.api_secret_enc, current_user.id)

    client = get_exchange_client(account.exchange, testnet=account.is_testnet)
    try:
        balances = await client.get_balances(api_key, api_secret)
        account.is_valid = True
        await db.commit()
        return AccountVerifyResponse(is_valid=True, balances=balances)
    except Exception as e:
        account.is_valid = False
        await db.commit()
        return AccountVerifyResponse(is_valid=False, error=str(e))


@router.get("/{account_id}/balances")
async def get_balances(
    account_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExchangeAccount).where(
            ExchangeAccount.id == account_id,
            ExchangeAccount.user_id == current_user.id,
        )
    )
    account = result.scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    api_key = decrypt_api_key(account.api_key_enc, current_user.id)
    api_secret = decrypt_api_key(account.api_secret_enc, current_user.id)

    client = get_exchange_client(account.exchange, testnet=account.is_testnet)
    balances = await client.get_balances(api_key, api_secret)
    return {"balances": balances}
