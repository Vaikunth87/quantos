from typing import Any
import uuid


class BotManager:
    def __init__(self):
        self._instances: dict = {}
        self._trades: dict = {}

    async def start_strategy(self, strategy_id: uuid.UUID, **kwargs) -> dict:
        self._instances[str(strategy_id)] = {"status": "running", **kwargs}
        return self._instances[str(strategy_id)]

    async def stop_strategy(self, strategy_id: uuid.UUID) -> None:
        self._instances.pop(str(strategy_id), None)

    def get_status(self, strategy_id: uuid.UUID) -> dict | None:
        return self._instances.get(str(strategy_id))

    def get_trades(self, strategy_id: uuid.UUID) -> list:
        return self._trades.get(str(strategy_id), [])


bot_manager = BotManager()
