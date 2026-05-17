import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from app.core.security import decode_token
from app.websocket.manager import manager

router = APIRouter()
logger = logging.getLogger(__name__)


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    token: str = Query(...),
):
    # Authenticate before accepting
    try:
        verified_id = decode_token(token)
        if verified_id != user_id:
            await websocket.close(code=4401)
            return
    except Exception:
        await websocket.close(code=4401)
        return

    await manager.connect(websocket, user_id)
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
                action  = msg.get("action")
                symbols = msg.get("symbols", [])

                if action == "subscribe":
                    manager.subscribe(user_id, symbols)
                    await websocket.send_text(json.dumps({
                        "type": "subscribed", "symbols": symbols
                    }))
                elif action == "unsubscribe":
                    manager.unsubscribe(user_id, symbols)
                    await websocket.send_text(json.dumps({
                        "type": "unsubscribed", "symbols": symbols
                    }))
                else:
                    await websocket.send_text(json.dumps({
                        "type": "error", "message": f"Unknown action: {action}"
                    }))
            except json.JSONDecodeError:
                await websocket.send_text(json.dumps({"type": "error", "message": "Invalid JSON"}))

    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
        logger.info("WebSocket disconnected: user=%s", user_id)
