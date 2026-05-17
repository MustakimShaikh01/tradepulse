"""
Celery tasks — alert evaluation triggered by tick events.
"""
import json
import logging
from datetime import datetime, timezone
from app.workers.celery_app import celery_app
from app.services.alert_evaluator import evaluate_condition

logger = logging.getLogger(__name__)


@celery_app.task(name="evaluate_alerts", bind=True, max_retries=3)
def evaluate_alerts(self, tick_payload: str):
    """
    Receives a raw tick JSON string published from Redis.
    Loads active alerts for the symbol and evaluates each condition.
    Fires notification task if condition is met.
    """
    try:
        tick = json.loads(tick_payload)
        symbol = tick["symbol"]
        price  = float(tick["price"])
        volume = int(tick.get("volume", 0))

        # Sync DB access via synchronous SQLAlchemy session for Celery worker
        from app.core.database import engine
        from app.models.alert import Alert
        from sqlalchemy.orm import Session

        with Session(engine.sync_engine) as session:
            alerts = session.query(Alert).filter(
                Alert.symbol == symbol,
                Alert.status == "active"
            ).all()

            for alert in alerts:
                triggered = evaluate_condition(
                    condition=alert.condition,
                    params=alert.params,
                    current_price=price,
                    volume=volume,
                )
                if triggered:
                    alert.status = "triggered"
                    alert.triggered_at = datetime.now(timezone.utc)
                    session.commit()
                    dispatch_notification.delay(
                        alert_id=str(alert.id),
                        user_id=str(alert.user_id),
                        symbol=symbol,
                        message=f"{symbol} alert triggered at ₹{price:,.2f}",
                        channels=alert.channels or ["in_app"],
                    )

    except Exception as exc:
        logger.exception("evaluate_alerts failed: %s", exc)
        raise self.retry(exc=exc, countdown=5)


@celery_app.task(name="dispatch_notification")
def dispatch_notification(alert_id: str, user_id: str, symbol: str, message: str, channels: list):
    """Routes notification to each requested channel."""
    if "telegram" in channels:
        _send_telegram(user_id, message)
    if "email" in channels:
        _send_email(user_id, message)
    # in_app is handled by WebSocket push from the API layer


def _send_telegram(user_id: str, message: str):
    """Fetches user chat_id and sends Telegram message."""
    from app.services.telegram import send_telegram_message
    from app.core.database import engine
    from app.models.user import User
    from sqlalchemy.orm import Session
    
    with Session(engine.sync_engine) as session:
        user = session.query(User).filter(User.id == user_id).first()
        if user and user.telegram_chat_id:
            send_telegram_message(user.telegram_chat_id, message)
        else:
            logger.warning("User %s has no telegram_chat_id", user_id)


def _send_email(user_id: str, message: str):
    """Stub — replace with fastapi-mail send call."""
    logger.info("Email → user=%s msg=%s", user_id, message)
