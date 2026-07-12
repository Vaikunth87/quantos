from typing import Any


class BaseExchangeClient:
    async def get_balances(self, api_key: str, api_secret: str) -> dict:
        return {}

    async def get_pairs(self) -> list:
        return []


class _StubClient(BaseExchangeClient):
    pass


def get_exchange_client(exchange: str, testnet: bool = False) -> BaseExchangeClient:
    return _StubClient()
