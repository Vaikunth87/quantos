import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import get_settings
from app.core.database import engine, Base
from app.api.v1 import (
    auth, accounts, strategies, backtests, market,
    orders, portfolio, risk, intelligence, onchain,
    news, factors, prediction_markets, hft, hedge_fund, websocket,
    simulation
)
from app.core.dependencies import get_current_user
from app.services.engines.engine_manager import engine_manager
from app.services.intelligence.news_aggregator import news_aggregator

settings = get_settings()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("quantos")


@asynccontextmanager
async def lifespan(app: FastAPI):
    import asyncio
    tasks = [
        asyncio.create_task(engine_manager.start_event_listener(), name="engine-event-listener"),
        asyncio.create_task(news_aggregator.start(), name="news-aggregator"),
    ]
    yield
    for t in tasks:
        t.cancel()
    await engine_manager.shutdown_all()


app = FastAPI(
    title="QuantOS",
    description="Institutional-Grade Multi-Asset Algorithmic Trading Platform",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.middleware("http")
async def log_requests(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        start = time.time()
        response = await call_next(request)
        ms = (time.time() - start) * 1000
        logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({ms:.0f}ms)")
        return response
    return await call_next(request)


# ─── Routers ──────────────────────────────────────────────────
app.include_router(auth.router,               prefix="/api/v1/auth",               tags=["auth"])
app.include_router(accounts.router,           prefix="/api/v1/accounts",           tags=["accounts"])
app.include_router(strategies.router,         prefix="/api/v1/strategies",         tags=["strategies"])
app.include_router(backtests.router,          prefix="/api/v1/backtests",          tags=["backtests"])
app.include_router(market.router,             prefix="/api/v1/market",             tags=["market"])
app.include_router(orders.router,             prefix="/api/v1/orders",             tags=["orders"])
app.include_router(portfolio.router,          prefix="/api/v1/portfolio",          tags=["portfolio"])
app.include_router(risk.router,               prefix="/api/v1/risk",               tags=["risk"])
app.include_router(intelligence.router,       prefix="/api/v1/intelligence",       tags=["intelligence"])
app.include_router(onchain.router,            prefix="/api/v1/onchain",            tags=["onchain"])
app.include_router(news.router,               prefix="/api/v1/news",               tags=["news"])
app.include_router(factors.router,            prefix="/api/v1/factors",            tags=["factors"])
app.include_router(prediction_markets.router, prefix="/api/v1/prediction-markets", tags=["prediction-markets"])
app.include_router(hft.router,                prefix="/api/v1/hft",                tags=["hft"])
app.include_router(hedge_fund.router,         prefix="/api/v1/hedge-fund",         tags=["hedge-fund"])
app.include_router(websocket.router)
app.include_router(
    simulation.router,
    prefix="/api/v1/simulation",
    tags=["simulation"],
    dependencies=[Depends(get_current_user)],
)


@app.get("/api/v1/health")
async def health_check():
    health = {"status": "ok", "services": {}}

    try:
        from app.core.database import async_session
        async with async_session() as session:
            await session.execute(text("SELECT 1"))
        health["services"]["database"] = "ok"
    except Exception as e:
        health["services"]["database"] = f"error: {e}"
        health["status"] = "degraded"

    try:
        import redis.asyncio as aioredis
        r = aioredis.from_url(settings.REDIS_URL)
        await r.ping()
        await r.aclose()
        health["services"]["redis"] = "ok"
    except Exception as e:
        health["services"]["redis"] = f"error: {e}"
        health["status"] = "degraded"

    health["services"]["engines"] = engine_manager.get_all_status()
    return health
