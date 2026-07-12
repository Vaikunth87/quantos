"""WebSocket endpoint for real-time strategy events."""

import asyncio
import json
import logging

import redis.asyncio as aioredis
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

from app.core.security import decode_token
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)
router = APIRouter()


@router.websocket("/ws/v1/live")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(default="")):
    """WebSocket endpoint that streams strategy events to the frontend.

    Connect with: ws://localhost:8000/ws/v1/live?token=<access_token>
    """
    # Authenticate
    payload = decode_token(token)
    if payload is None or payload.get("type") != "access":
        await websocket.close(code=4001, reason="Invalid token")
        return

    user_id = payload.get("sub")
    await websocket.accept()
    logger.info(f"WebSocket connected for user {user_id}")

    # Subscribe to Redis Pub/Sub for strategy events
    r = aioredis.from_url(settings.REDIS_URL)
    pubsub = r.pubsub()
    await pubsub.subscribe("strategy:events")

    try:
        while True:
            # Check for messages from Redis
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message and message["type"] == "message":
                data = message["data"]
                if isinstance(data, bytes):
                    data = data.decode()
                await websocket.send_text(data)

            # Small sleep to prevent busy loop
            await asyncio.sleep(0.1)

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for user {user_id}")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        await pubsub.unsubscribe("strategy:events")
        await pubsub.aclose()
        await r.aclose()
