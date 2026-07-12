from app.services.exchange.base import BaseExchangeClient


class CoinDCXClient(BaseExchangeClient):
    async def get_pairs(self) -> list:
        return []

    async def get_balances(self, api_key: str = "", api_secret: str = "") -> dict:
        return {}
