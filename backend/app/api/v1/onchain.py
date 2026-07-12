"""On-Chain Analytics API."""

from fastapi import APIRouter, Depends, Query
from app.core.dependencies import get_current_user

router = APIRouter()


@router.get("/metrics/{symbol}")
async def onchain_metrics(symbol: str, current_user=Depends(get_current_user)):
    """Core on-chain metrics for a crypto asset."""
    return {
        "symbol": symbol,
        "active_addresses": 0,
        "transaction_count": 0,
        "transaction_volume_usd": 0,
        "avg_transaction_value": 0,
        "hash_rate": 0,
        "mining_difficulty": 0,
        "network_fees": 0,
        "nvt_ratio": 0,
        "realized_cap": 0,
        "mvrv_ratio": 0,
        "sopr": 0,
    }


@router.get("/exchange-flows")
async def exchange_flows(symbol: str = "BTC", period: str = "24h",
                          current_user=Depends(get_current_user)):
    """Exchange inflows and outflows — whale movement signals."""
    return {
        "symbol": symbol,
        "period": period,
        "inflow_usd": 0,
        "outflow_usd": 0,
        "net_flow": 0,
        "inflow_txns": 0,
        "outflow_txns": 0,
        "top_exchanges": [],
    }


@router.get("/whale-alerts")
async def whale_alerts(min_usd: float = 1_000_000, limit: int = 20,
                        current_user=Depends(get_current_user)):
    """Large transaction alerts across chains."""
    return {"alerts": []}


@router.get("/defi-metrics")
async def defi_metrics(current_user=Depends(get_current_user)):
    """DeFi ecosystem metrics — TVL, yields, liquidations."""
    return {
        "total_tvl_usd": 0,
        "top_protocols": [],
        "top_yields": [],
        "recent_liquidations": [],
    }


@router.get("/supply-analysis/{symbol}")
async def supply_analysis(symbol: str, current_user=Depends(get_current_user)):
    """Supply distribution — long-term holders, short-term holders, exchanges."""
    return {
        "symbol": symbol,
        "circulating_supply": 0,
        "exchange_supply_pct": 0,
        "long_term_holders_pct": 0,
        "short_term_holders_pct": 0,
        "illiquid_supply_pct": 0,
    }
