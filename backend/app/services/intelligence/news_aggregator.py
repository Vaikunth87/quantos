"""News & Event Intelligence — aggregates from multiple sources."""

import asyncio
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

SOURCES = [
    "newsapi",          # general financial news
    "cryptocompare",    # crypto-specific news
    "coingecko",        # crypto news
    "seeking_alpha",    # equity research
    "benzinga",         # financial news
    "rss_feeds",        # custom RSS
]


class NewsAggregator:
    def __init__(self):
        self._running = False
        self._cache: List[Dict] = []

    async def start(self):
        self._running = True
        logger.info("NewsAggregator: starting...")
        while self._running:
            try:
                await self._fetch_all()
                await asyncio.sleep(60)
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.warning(f"NewsAggregator error: {e}")
                await asyncio.sleep(30)

    async def _fetch_all(self):
        # TODO: integrate real news APIs
        pass

    def get_latest(self, limit: int = 50) -> List[Dict]:
        return self._cache[-limit:]

    def stop(self):
        self._running = False


news_aggregator = NewsAggregator()
