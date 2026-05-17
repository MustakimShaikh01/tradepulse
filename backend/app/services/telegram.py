"""
Real Telegram notification using python-telegram-bot.
Called by Celery dispatch_notification task.
"""
import asyncio
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)


def send_telegram_message(chat_id: str, text: str) -> None:
    """
    Synchronous wrapper for Celery tasks.
    Uses asyncio.run() because python-telegram-bot v21+ is async.
    """
    if not settings.TELEGRAM_BOT_TOKEN:
        logger.warning("TELEGRAM_BOT_TOKEN not set — skipping Telegram notification")
        return

    async def _send():
        try:
            from telegram import Bot
            bot = Bot(token=settings.TELEGRAM_BOT_TOKEN)
            await bot.send_message(
                chat_id=chat_id,
                text=f"🔔 *TradePulse AI Alert*\n\n{text}",
                parse_mode="Markdown",
            )
            logger.info("Telegram sent to chat_id=%s", chat_id)
        except Exception as exc:
            logger.error("Telegram send failed: %s", exc)

    try:
        asyncio.run(_send())
    except RuntimeError:
        # Already inside an event loop (shouldn't happen in Celery, but just in case)
        loop = asyncio.new_event_loop()
        loop.run_until_complete(_send())
        loop.close()
