"""
WebSocket connection manager.
Tracks active connections per user and handles symbol subscription fan-out via Redis Pub/Sub.
"""
import json
import asyncio
import logging
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        # user_id → list of active WebSocket connections
        self._connections: dict[str, list[WebSocket]] = {}
        # user_id → set of subscribed symbols
        self._subscriptions: dict[str, set[str]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self._connections.setdefault(user_id, []).append(websocket)
        self._subscriptions.setdefault(user_id, set())
        logger.info("WS connected: user=%s", user_id)

    def disconnect(self, websocket: WebSocket, user_id: str):
        conns = self._connections.get(user_id, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns:
            self._connections.pop(user_id, None)
            self._subscriptions.pop(user_id, None)
        logger.info("WS disconnected: user=%s", user_id)

    def subscribe(self, user_id: str, symbols: list[str]):
        self._subscriptions.setdefault(user_id, set()).update(
            s.upper() for s in symbols
        )

    def unsubscribe(self, user_id: str, symbols: list[str]):
        subs = self._subscriptions.get(user_id, set())
        for s in symbols:
            subs.discard(s.upper())

    async def push_tick(self, symbol: str, data: dict):
        """Broadcast a tick to all users subscribed to this symbol."""
        message = json.dumps({"type": "tick", **data})
        for user_id, symbols in list(self._subscriptions.items()):
            if symbol.upper() in symbols:
                for ws in list(self._connections.get(user_id, [])):
                    try:
                        await ws.send_text(message)
                    except Exception:
                        self.disconnect(ws, user_id)

    async def push_alert(self, user_id: str, alert_id: str, message: str):
        """Send an alert notification to a specific user."""
        payload = json.dumps({"type": "alert", "alert_id": alert_id, "message": message})
        for ws in list(self._connections.get(user_id, [])):
            try:
                await ws.send_text(payload)
            except Exception:
                self.disconnect(ws, user_id)


# Singleton — imported by WebSocket route and Celery bridge
manager = ConnectionManager()
