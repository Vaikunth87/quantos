from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://quantos:changeme@db:5432/quantos"
    CLICKHOUSE_HOST: str = "clickhouse"
    CLICKHOUSE_PORT: int = 9000
    CLICKHOUSE_DB: str = "quantos"

    # Cache & Messaging
    REDIS_URL: str = "redis://redis:6379/0"
    KAFKA_BROKERS: str = "kafka:29092"

    # Auth
    JWT_SECRET_KEY: str = "changeme"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    MASTER_ENCRYPTION_KEY: str = "changeme"

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost"

    # Market Data
    POLYGON_API_KEY: str = ""
    ALPHA_VANTAGE_API_KEY: str = ""
    NEWSAPI_KEY: str = ""
    GLASSNODE_API_KEY: str = ""
    CRYPTOCOMPARE_API_KEY: str = ""
    FRED_API_KEY: str = ""

    # Prediction Markets
    KALSHI_API_KEY: str = ""
    KALSHI_API_SECRET: str = ""
    POLYMARKET_PRIVATE_KEY: str = ""

    # AI
    ANTHROPIC_API_KEY: str = ""
    OPENAI_API_KEY: str = ""

    # Notifications
    TELEGRAM_BOT_TOKEN: str = ""
    DISCORD_WEBHOOK_URL: str = ""

    # Engines
    HFT_ENGINE_ENABLED: bool = False
    HUMMINGBOT_ENABLED: bool = True
    FREQTRADE_ENABLED: bool = True
    LEAN_ENABLED: bool = True
    JESSE_ENABLED: bool = True

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
