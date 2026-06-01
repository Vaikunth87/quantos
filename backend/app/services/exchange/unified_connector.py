"""Universal Exchange Connector using CCXT.

Supports 100+ exchanges across crypto, with extensibility for equities/forex via broker APIs.
Handles order routing, position management, and real-time data feeds.
"""

import asyncio
import logging
from typing import Any, Dict, List, Optional

import ccxt.async_support as ccxt

logger = logging.getLogger(__name__)

# All CCXT-supported exchanges (100+)
SUPPORTED_CRYPTO_EXCHANGES = ccxt.exchanges

# Asset class → supported exchanges mapping
ASSET_CLASS_EXCHANGES = {
    "crypto": [
        "binance", "bybit", "okx", "coinbase", "kraken", "kucoin",
        "bitget", "gate", "mexc", "huobi", "bitfinex", "deribit",
        "hyperliquid", "delta", "phemex", "bitmex", "ftx",
    ],
    "forex": ["oanda", "ig", "interactive_brokers"],
    "equity": ["interactive_brokers", "alpaca", "tradier", "tastytrade"],
    "futures": ["interactive_brokers", "binance", "bybit", "deribit"],
    "options": ["deribit", "interactive_brokers", "tastytrade"],
    "prediction": ["kalshi", "polymarket"],
}


class UnifiedConnector:
    """Single interface for all exchange interactions."""

    def __init__(self, exchange_id: str, api_key: str, api_secret: str,
                 passphrase: str = "", testnet: bool = False, extra: dict = None):
        self.exchange_id = exchange_id
        self.testnet = testnet
        self._exchange: Optional[ccxt.Exchange] = None
        self._config = {
            "apiKey": api_key,
            "secret": api_secret,
            **({"password": passphrase} if passphrase else {}),
            "enableRateLimit": True,
            **(extra or {}),
        }
        if testnet:
            self._config["options"] = {"defaultType": "future"}

    async def connect(self) -> None:
        exchange_class = getattr(ccxt, self.exchange_id, None)
        if exchange_class is None:
            raise ValueError(f"Exchange '{self.exchange_id}' not supported by CCXT")
        self._exchange = exchange_class(self._config)
        if self.testnet and hasattr(self._exchange, "set_sandbox_mode"):
            self._exchange.set_sandbox_mode(True)
        await self._exchange.load_markets()
        logger.info(f"Connected to {self.exchange_id} (testnet={self.testnet})")

    async def disconnect(self) -> None:
        if self._exchange:
            await self._exchange.close()

    # ─── Market Data ──────────────────────────────────────────
    async def fetch_ticker(self, symbol: str) -> Dict[str, Any]:
        return await self._exchange.fetch_ticker(symbol)

    async def fetch_orderbook(self, symbol: str, limit: int = 20) -> Dict[str, Any]:
        return await self._exchange.fetch_order_book(symbol, limit)

    async def fetch_ohlcv(self, symbol: str, timeframe: str = "1m", limit: int = 500) -> List:
        return await self._exchange.fetch_ohlcv(symbol, timeframe, limit=limit)

    async def fetch_trades(self, symbol: str, limit: int = 100) -> List:
        return await self._exchange.fetch_trades(symbol, limit=limit)

    # ─── Account ──────────────────────────────────────────────
    async def fetch_balance(self) -> Dict[str, Any]:
        return await self._exchange.fetch_balance()

    async def fetch_positions(self, symbol: str = None) -> List:
        if hasattr(self._exchange, "fetch_positions"):
            return await self._exchange.fetch_positions([symbol] if symbol else None)
        return []

    # ─── Orders ───────────────────────────────────────────────
    async def create_order(self, symbol: str, order_type: str, side: str,
                           amount: float, price: float = None, params: dict = None) -> Dict[str, Any]:
        return await self._exchange.create_order(symbol, order_type, side, amount, price, params or {})

    async def cancel_order(self, order_id: str, symbol: str) -> Dict[str, Any]:
        return await self._exchange.cancel_order(order_id, symbol)

    async def fetch_order(self, order_id: str, symbol: str) -> Dict[str, Any]:
        return await self._exchange.fetch_order(order_id, symbol)

    async def fetch_open_orders(self, symbol: str = None) -> List:
        return await self._exchange.fetch_open_orders(symbol)

    async def fetch_closed_orders(self, symbol: str = None, limit: int = 50) -> List:
        return await self._exchange.fetch_closed_orders(symbol, limit=limit)

    # ─── Advanced Orders ──────────────────────────────────────
    async def create_twap_order(self, symbol: str, side: str, total_amount: float,
                                 duration_seconds: int, slices: int = 10) -> List[Dict]:
        """Execute TWAP order by splitting into equal slices over duration."""
        slice_amount = total_amount / slices
        interval = duration_seconds / slices
        results = []
        for i in range(slices):
            try:
                result = await self.create_order(symbol, "market", side, slice_amount)
                results.append(result)
                if i < slices - 1:
                    await asyncio.sleep(interval)
            except Exception as e:
                logger.error(f"TWAP slice {i} failed: {e}")
        return results

    # ─── Exchange Info ─────────────────────────────────────────
    async def get_markets(self) -> Dict[str, Any]:
        return self._exchange.markets or {}

    async def get_symbols(self) -> List[str]:
        markets = await self.get_markets()
        return list(markets.keys())

    def get_exchange_info(self) -> Dict[str, Any]:
        if not self._exchange:
            return {}
        return {
            "id": self._exchange.id,
            "name": self._exchange.name,
            "has": self._exchange.has,
            "timeframes": self._exchange.timeframes,
        }


class ConnectorRegistry:
    """Manages all active exchange connections for all users."""

    def __init__(self):
        self._connectors: Dict[str, UnifiedConnector] = {}

    def _key(self, account_id: str) -> str:
        return str(account_id)

    async def get_or_create(self, account_id: str, exchange_id: str,
                             api_key: str, api_secret: str,
                             passphrase: str = "", testnet: bool = False,
                             extra: dict = None) -> UnifiedConnector:
        key = self._key(account_id)
        if key not in self._connectors:
            conn = UnifiedConnector(exchange_id, api_key, api_secret, passphrase, testnet, extra)
            await conn.connect()
            self._connectors[key] = conn
        return self._connectors[key]

    def get(self, account_id: str) -> Optional[UnifiedConnector]:
        return self._connectors.get(self._key(account_id))

    async def remove(self, account_id: str) -> None:
        key = self._key(account_id)
        if key in self._connectors:
            await self._connectors[key].disconnect()
            del self._connectors[key]

    async def shutdown_all(self) -> None:
        for conn in self._connectors.values():
            await conn.disconnect()
        self._connectors.clear()


connector_registry = ConnectorRegistry()
