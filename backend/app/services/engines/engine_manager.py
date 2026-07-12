"""Engine Manager — routes strategies to the right execution engine.

Supported engines:
- custom:      lightweight asyncio strategies (built-in)
- hummingbot:  market making, arbitrage, cross-exchange
- freqtrade:   ML-based crypto strategies
- lean:        QuantConnect LEAN — equities, options, futures
- jesse:       crypto backtesting + live
- hft:         ultra-low latency custom engine
"""

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Optional
from uuid import UUID

import redis.asyncio as aioredis

from app.config import get_settings

logger = logging.getLogger(__name__)

ENGINE_CHANNELS = {
    "hummingbot": "hummingbot:commands",
    "freqtrade":  "freqtrade:commands",
    "lean":       "lean:commands",
    "jesse":      "jesse:commands",
    "hft":        "hft:commands",
}


class EngineInstance:
    def __init__(self, strategy_id: UUID, engine: str, strategy_type: str,
                 symbol: str, is_paper: bool):
        self.strategy_id = strategy_id
        self.engine = engine
        self.strategy_type = strategy_type
        self.symbol = symbol
        self.is_paper = is_paper
        self.started_at = datetime.now(timezone.utc)
        self.is_running = True
        self.tick_count = 0
        self.trade_count = 0
        self.error_count = 0
        self.trades: list[dict] = []
        self.pnl = 0.0
        self.last_price = None

    def update_from_event(self, event_type: str, data: dict):
        if event_type == "tick":
            self.tick_count = data.get("tick_count", self.tick_count)
            self.trade_count = data.get("trade_count", self.trade_count)
            self.pnl = data.get("pnl", self.pnl)
            self.last_price = data.get("price", self.last_price)
        elif event_type == "trade":
            self.trade_count += 1
            self.trades.append(data)
            if len(self.trades) > 1000:
                self.trades = self.trades[-1000:]
        elif event_type == "error":
            self.error_count += 1
        elif event_type == "status" and data.get("status") == "stopped":
            self.is_running = False

    def to_dict(self) -> dict:
        return {
            "strategy_id": str(self.strategy_id),
            "engine": self.engine,
            "strategy_type": self.strategy_type,
            "symbol": self.symbol,
            "is_paper": self.is_paper,
            "is_running": self.is_running,
            "tick_count": self.tick_count,
            "trade_count": self.trade_count,
            "error_count": self.error_count,
            "pnl": self.pnl,
            "last_price": self.last_price,
            "started_at": self.started_at.isoformat(),
        }


class EngineManager:
    def __init__(self):
        self._instances: Dict[UUID, EngineInstance] = {}

    @property
    def running_count(self) -> int:
        return sum(1 for i in self._instances.values() if i.is_running)

    def get_instance(self, strategy_id: UUID) -> Optional[EngineInstance]:
        return self._instances.get(strategy_id)

    async def start_strategy(self, strategy_id: UUID, engine: str,
                              strategy_type: str, symbol: str, config: dict,
                              api_key: str, api_secret: str, is_paper: bool,
                              exchange: str = "binance") -> EngineInstance:
        existing = self._instances.get(strategy_id)
        if existing and existing.is_running:
            raise ValueError(f"Strategy {strategy_id} already running on {existing.engine}")

        if engine in ENGINE_CHANNELS:
            await self._send_command(engine, {
                "action": "start",
                "strategy_id": str(strategy_id),
                "strategy_type": strategy_type,
                "symbol": symbol,
                "config": config,
                "api_key": api_key,
                "api_secret": api_secret,
                "is_paper": is_paper,
                "exchange": exchange,
            })
        else:
            raise ValueError(f"Unknown engine: {engine}")

        instance = EngineInstance(strategy_id, engine, strategy_type, symbol, is_paper)
        self._instances[strategy_id] = instance
        logger.info(f"EngineManager: started {strategy_type} on {engine} for {symbol} (id={strategy_id})")
        return instance

    async def stop_strategy(self, strategy_id: UUID) -> bool:
        instance = self._instances.get(strategy_id)
        if not instance or not instance.is_running:
            return False
        if instance.engine in ENGINE_CHANNELS:
            await self._send_command(instance.engine, {
                "action": "stop",
                "strategy_id": str(strategy_id),
            })
            instance.is_running = False
        return True

    async def _send_command(self, engine: str, cmd: dict) -> None:
        settings = get_settings()
        r = aioredis.from_url(settings.REDIS_URL)
        channel = ENGINE_CHANNELS[engine]
        await r.publish(channel, json.dumps(cmd))
        await r.aclose()

    def get_status(self, strategy_id: UUID) -> Optional[dict]:
        inst = self._instances.get(strategy_id)
        return inst.to_dict() if inst else None

    def get_all_status(self) -> list[dict]:
        return [i.to_dict() for i in self._instances.values()]

    async def start_event_listener(self):
        settings = get_settings()
        while True:
            try:
                r = aioredis.from_url(settings.REDIS_URL)
                pubsub = r.pubsub()
                await pubsub.subscribe("strategy:events")
                logger.info("EngineManager: event listener connected")
                async for message in pubsub.listen():
                    if message["type"] != "message":
                        continue
                    try:
                        data = message["data"]
                        if isinstance(data, bytes):
                            data = data.decode()
                        event = json.loads(data)
                        sid = UUID(event.get("strategy_id", ""))
                        inst = self._instances.get(sid)
                        if inst:
                            inst.update_from_event(event.get("type", ""), event.get("data", {}))
                    except Exception as e:
                        logger.debug(f"Event parse error: {e}")
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.warning(f"EngineManager event listener error: {e}. Reconnecting in 5s...")
                await asyncio.sleep(5)

    async def shutdown_all(self):
        for strategy_id, inst in self._instances.items():
            if inst.is_running:
                try:
                    await self.stop_strategy(strategy_id)
                except Exception:
                    pass


engine_manager = EngineManager()
