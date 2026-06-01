"""Hedge Fund Operations API — NAV, investors, reporting, compliance."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from app.core.dependencies import get_current_user

router = APIRouter()


class FundCreate(BaseModel):
    name: str
    description: str = ""
    base_currency: str = "USD"
    management_fee: float = 2.0
    performance_fee: float = 20.0
    hurdle_rate: float = 0.0


class InvestorCreate(BaseModel):
    fund_id: str
    name: str
    email: str
    initial_investment: float
    is_accredited: bool = False


@router.get("/funds")
async def list_funds(current_user=Depends(get_current_user)):
    return {"funds": []}


@router.post("/funds")
async def create_fund(data: FundCreate, current_user=Depends(get_current_user)):
    return {"id": "fund-id", **data.dict()}


@router.get("/funds/{fund_id}/nav")
async def get_nav(fund_id: str, current_user=Depends(get_current_user)):
    """Current NAV per share and AUM."""
    return {
        "fund_id": fund_id,
        "nav_per_share": 100.0,
        "aum": 0,
        "total_shares": 0,
        "high_water_mark": 100.0,
        "ytd_return": 0,
        "since_inception_return": 0,
    }


@router.get("/funds/{fund_id}/investors")
async def list_investors(fund_id: str, current_user=Depends(get_current_user)):
    return {"investors": []}


@router.post("/funds/{fund_id}/investors")
async def add_investor(fund_id: str, data: InvestorCreate,
                        current_user=Depends(get_current_user)):
    return {"id": "investor-id", **data.dict()}


@router.get("/funds/{fund_id}/report")
async def generate_report(fund_id: str, period: str = "monthly",
                           current_user=Depends(get_current_user)):
    """Investor/compliance report — returns, attribution, risk metrics."""
    return {
        "fund_id": fund_id,
        "period": period,
        "performance": {},
        "risk_metrics": {},
        "attribution": {},
        "top_positions": [],
        "transactions": [],
        "fees_accrued": 0,
    }


@router.get("/funds/{fund_id}/compliance")
async def compliance_report(fund_id: str, current_user=Depends(get_current_user)):
    """Compliance and regulatory reporting data."""
    return {
        "fund_id": fund_id,
        "position_limits_status": "ok",
        "concentration_limits": [],
        "restricted_securities": [],
        "trade_violations": [],
    }
