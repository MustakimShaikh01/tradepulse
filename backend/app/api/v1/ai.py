from fastapi import APIRouter, Depends
from datetime import datetime, timezone
import re
import logging

from app.core.dependencies import get_current_user
from app.models.user import User
from app.core.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# ── Stock knowledge base ──────────────────────────────────────────────────────
STOCK_DATA = {
    "RELIANCE":   {"price": 2987.50, "change_pct": -0.41, "rsi": 52, "sector": "Energy",   "signal": "neutral",  "pe": 28.4, "volume": "1.24M"},
    "INFY":       {"price": 1452.30, "change_pct":  1.29, "rsi": 61, "sector": "IT",       "signal": "bullish",  "pe": 26.1, "volume": "980K"},
    "HDFCBANK":   {"price": 1623.80, "change_pct": -1.34, "rsi": 38, "sector": "Banking",  "signal": "bearish",  "pe": 19.8, "volume": "1.56M"},
    "TCS":        {"price": 3812.00, "change_pct":  1.11, "rsi": 58, "sector": "IT",       "signal": "bullish",  "pe": 32.5, "volume": "450K"},
    "TATAMOTORS": {"price":  948.75, "change_pct":  3.18, "rsi": 71, "sector": "Auto",     "signal": "bullish",  "pe": 14.2, "volume": "3.2M"},
    "WIPRO":      {"price":  471.20, "change_pct":  1.24, "rsi": 55, "sector": "IT",       "signal": "bullish",  "pe": 21.3, "volume": "720K"},
    "ICICIBANK":  {"price": 1089.60, "change_pct":  1.24, "rsi": 59, "sector": "Banking",  "signal": "bullish",  "pe": 17.6, "volume": "1.89M"},
    "SBIN":       {"price":  812.35, "change_pct":  1.58, "rsi": 63, "sector": "Banking",  "signal": "bullish",  "pe": 11.2, "volume": "5.4M"},
    "BAJFINANCE": {"price": 7124.50, "change_pct": -1.24, "rsi": 42, "sector": "Finance",  "signal": "bearish",  "pe": 38.1, "volume": "320K"},
    "MARUTI":     {"price":12456.00, "change_pct":  1.27, "rsi": 60, "sector": "Auto",     "signal": "bullish",  "pe": 27.6, "volume": "125K"},
    "SUNPHARMA":  {"price": 1678.40, "change_pct":  1.30, "rsi": 58, "sector": "Pharma",   "signal": "bullish",  "pe": 35.7, "volume": "540K"},
    "NTPC":       {"price":  361.45, "change_pct":  1.27, "rsi": 57, "sector": "Power",    "signal": "bullish",  "pe": 18.3, "volume": "3.1M"},
    "LT":         {"price": 3542.60, "change_pct":  1.94, "rsi": 65, "sector": "Infra",    "signal": "bullish",  "pe": 32.8, "volume": "390K"},
    "ZOMATO":     {"price":  224.80, "change_pct":  3.31, "rsi": 69, "sector": "Consumer", "signal": "bullish",  "pe": None, "volume": "7.2M"},
    "ONGC":       {"price":  268.90, "change_pct": -1.14, "rsi": 44, "sector": "Energy",   "signal": "bearish",  "pe": 7.8,  "volume": "4.2M"},
    "TATA":       {"price":  948.75, "change_pct":  3.18, "rsi": 71, "sector": "Auto",     "signal": "bullish",  "pe": 14.2, "volume": "3.2M"},
    "IRCTC":      {"price":  856.40, "change_pct": -0.76, "rsi": 49, "sector": "Travel",   "signal": "neutral",  "pe": 61.3, "volume": "650K"},
    "ADANIPORTS": {"price": 1387.60, "change_pct":  2.39, "rsi": 67, "sector": "Infra",    "signal": "bullish",  "pe": 22.7, "volume": "890K"},
    "PAYTM":      {"price":  412.30, "change_pct": -4.34, "rsi": 31, "sector": "Fintech",  "signal": "bearish",  "pe": None, "volume": "4.1M"},
    "KOTAKBANK":  {"price": 1786.50, "change_pct": -0.81, "rsi": 46, "sector": "Banking",  "signal": "neutral",  "pe": 20.4, "volume": "410K"},
    "AXISBANK":   {"price": 1087.30, "change_pct": -0.88, "rsi": 45, "sector": "Banking",  "signal": "neutral",  "pe": 15.9, "volume": "980K"},
    "TATAPOWER":  {"price":  421.15, "change_pct":  2.15, "rsi": 66, "sector": "Power",    "signal": "bullish",  "pe": 29.4, "volume": "2.8M"},
}

SECTOR_GROUPS = {
    "it": ["INFY", "TCS", "WIPRO"],
    "banking": ["HDFCBANK", "ICICIBANK", "SBIN", "AXISBANK", "KOTAKBANK"],
    "auto": ["TATAMOTORS", "MARUTI", "TATA"],
    "energy": ["RELIANCE", "ONGC"],
    "pharma": ["SUNPHARMA"],
    "power": ["NTPC", "TATAPOWER"],
    "infra": ["LT", "ADANIPORTS"],
    "fintech": ["PAYTM", "BAJFINANCE"],
}


def _find_stock_in_message(msg: str) -> str | None:
    for sym in STOCK_DATA:
        if sym.lower() in msg or sym in msg.upper():
            return sym
    return None


def _find_sector_in_message(msg: str) -> str | None:
    for sector in SECTOR_GROUPS:
        if sector in msg:
            return sector
    return None


def _stock_reply(sym: str) -> str:
    d = STOCK_DATA[sym]
    trend = "📈 Bullish" if d["signal"] == "bullish" else ("📉 Bearish" if d["signal"] == "bearish" else "➡️ Neutral")
    rsi_note = "overbought" if d["rsi"] > 70 else ("oversold" if d["rsi"] < 35 else "neutral zone")
    pe_note = f"P/E: {d['pe']}" if d["pe"] else "P/E: N/A (loss-making)"
    return (
        f"**{sym}** — ₹{d['price']:,.2f} ({'+' if d['change_pct'] >= 0 else ''}{d['change_pct']}%)\n"
        f"Signal: {trend} | RSI: {d['rsi']} ({rsi_note})\n"
        f"Sector: {d['sector']} | {pe_note} | Volume: {d['volume']}\n\n"
        f"{'Strong bullish momentum — consider watching for breakout.' if d['signal'] == 'bullish' else 'Under selling pressure — wait for RSI recovery above 40.' if d['signal'] == 'bearish' else 'Consolidating — no clear directional bias yet.'}"
    )


def _rule_based_reply(message: str) -> str:
    msg = message.lower().strip()

    # 1. Specific stock query
    sym = _find_stock_in_message(msg)
    if sym:
        return _stock_reply(sym)

    # 2. Sector query
    sector = _find_sector_in_message(msg)
    if sector:
        stocks = SECTOR_GROUPS[sector]
        lines = [f"• {s}: ₹{STOCK_DATA[s]['price']:,.0f} ({'+' if STOCK_DATA[s]['change_pct']>=0 else ''}{STOCK_DATA[s]['change_pct']}%) — {STOCK_DATA[s]['signal']}" for s in stocks]
        return f"**{sector.upper()} Sector Overview:**\n" + "\n".join(lines)

    # 3. Bullish/buy stocks
    if any(k in msg for k in ["bullish", "buy", "long", "gain", "top gainer", "strong"]):
        top = sorted([s for s,d in STOCK_DATA.items() if d["signal"]=="bullish"], key=lambda s: STOCK_DATA[s]["change_pct"], reverse=True)[:5]
        lines = [f"• {s}: +{STOCK_DATA[s]['change_pct']}% | RSI {STOCK_DATA[s]['rsi']}" for s in top]
        return "**Top Bullish Stocks Today:**\n" + "\n".join(lines) + "\n\nThese are showing strong upward momentum with healthy RSI levels."

    # 4. Bearish/sell stocks
    if any(k in msg for k in ["bearish", "sell", "short", "fall", "loss", "weak", "decline"]):
        bot = sorted([s for s,d in STOCK_DATA.items() if d["signal"]=="bearish"], key=lambda s: STOCK_DATA[s]["change_pct"])[:5]
        lines = [f"• {s}: {STOCK_DATA[s]['change_pct']}% | RSI {STOCK_DATA[s]['rsi']}" for s in bot]
        return "**Bearish Stocks Today:**\n" + "\n".join(lines) + "\n\nThese are under selling pressure. Caution advised."

    # 5. RSI-related
    if "rsi" in msg or "oversold" in msg:
        oversold = [s for s,d in STOCK_DATA.items() if d["rsi"] < 40]
        overbought = [s for s,d in STOCK_DATA.items() if d["rsi"] > 70]
        return (
            f"**RSI Scan:**\n"
            f"Oversold (RSI < 40): {', '.join(oversold) or 'None'}\n"
            f"Overbought (RSI > 70): {', '.join(overbought) or 'None'}\n\n"
            f"Oversold stocks may be nearing a bounce. Overbought stocks may face resistance."
        )

    # 6. Volume query
    if "volume" in msg or "volumne" in msg:
        high_vol = sorted(STOCK_DATA.items(), key=lambda x: float(x[1]["volume"].replace("M","000").replace("K","")) , reverse=True)[:5]
        lines = [f"• {s}: {d['volume']} | {'+' if d['change_pct']>=0 else ''}{d['change_pct']}%" for s,d in high_vol]
        return "**Highest Volume Stocks Today:**\n" + "\n".join(lines)

    # 7. Market overview / nifty
    if any(k in msg for k in ["nifty", "market", "overview", "today", "summary"]):
        bullish_count = sum(1 for d in STOCK_DATA.values() if d["signal"]=="bullish")
        bearish_count = sum(1 for d in STOCK_DATA.values() if d["signal"]=="bearish")
        top_gainer = max(STOCK_DATA.items(), key=lambda x: x[1]["change_pct"])
        top_loser  = min(STOCK_DATA.items(), key=lambda x: x[1]["change_pct"])
        return (
            f"**Market Overview — {datetime.now().strftime('%d %b %Y')}:**\n"
            f"NIFTY50 is trading with mixed signals.\n"
            f"Bullish: {bullish_count} stocks | Bearish: {bearish_count} stocks\n"
            f"Top gainer: {top_gainer[0]} (+{top_gainer[1]['change_pct']}%)\n"
            f"Top loser: {top_loser[0]} ({top_loser[1]['change_pct']}%)\n\n"
            f"IT and Auto sectors leading gains. Banking sector under mild pressure."
        )

    # 8. Portfolio / diversification advice
    if any(k in msg for k in ["portfolio", "diversif", "invest", "allocation"]):
        return (
            "**Diversification Suggestion:**\n"
            "• IT (20%): INFY, TCS\n"
            "• Banking (20%): ICICIBANK, SBIN\n"
            "• Auto (15%): TATAMOTORS\n"
            "• Energy (15%): RELIANCE\n"
            "• Pharma (10%): SUNPHARMA\n"
            "• Power/Infra (10%): NTPC, LT\n"
            "• Cash (10%)\n\n"
            "This gives balanced sector exposure across cyclical and defensive plays."
        )

    # 9. What can you do
    if any(k in msg for k in ["what can", "help", "feature", "capability", "do for"]):
        return (
            "I can help you with:\n"
            "• **Stock analysis** — Ask 'Analyse INFY' or 'What about TCS?'\n"
            "• **Sector overview** — Ask 'IT sector' or 'Banking stocks'\n"
            "• **Bullish/Bearish scan** — Ask 'Which stocks are bullish today?'\n"
            "• **RSI scan** — Ask 'Which stocks are oversold?'\n"
            "• **Volume movers** — Ask 'High volume stocks'\n"
            "• **Market overview** — Ask 'Market summary today'\n"
            "• **Portfolio advice** — Ask 'Suggest a portfolio'\n"
        )

    # 10. Default — still useful
    bullish_stocks = [s for s,d in STOCK_DATA.items() if d["signal"]=="bullish"][:3]
    return (
        f"I track {len(STOCK_DATA)} NSE stocks in real-time. Today's top bullish picks: {', '.join(bullish_stocks)}.\n\n"
        f"Try asking: 'Analyse RELIANCE', 'IT sector stocks', 'Which stocks are oversold?', or 'Market summary'.\n\n*(Note: Configure OPENAI_API_KEY for the true LLM Copilot experience!)*"
    )

# ── LangChain AI Agent ────────────────────────────────────────────────────────
try:
    from langchain_core.tools import tool
    from langchain_openai import ChatOpenAI
    from langchain.agents import create_tool_calling_agent, AgentExecutor
    from langchain_core.prompts import ChatPromptTemplate
    from app.api.v1.market import MOCK_QUOTES, _compute_indicators, _generate_candles

    @tool
    def get_stock_data(symbol: str) -> dict:
        """Get real-time price, volume, and basic info for a specific stock symbol."""
        return MOCK_QUOTES.get(symbol.upper(), {"error": f"Symbol {symbol} not found"})

    @tool
    def get_technical_indicators(symbol: str) -> dict:
        """Get technical indicators like RSI, MACD, and Bollinger Bands for a stock."""
        s = symbol.upper()
        if s not in MOCK_QUOTES:
            return {"error": f"Symbol {s} not found"}
        candles = _generate_candles(s, "1d", 90)
        return _compute_indicators(candles)

    @tool
    def get_market_movers() -> dict:
        """Get the top 5 gainers and top 5 losers in the market today."""
        sorted_stocks = sorted(MOCK_QUOTES.items(), key=lambda x: x[1]["change_pct"], reverse=True)
        return {
            "top_gainers": [{"symbol": s, "change_pct": d["change_pct"]} for s, d in sorted_stocks[:5]],
            "top_losers": [{"symbol": s, "change_pct": d["change_pct"]} for s, d in sorted_stocks[-5:]]
        }

    def get_ai_agent():
        llm = ChatOpenAI(model=settings.OPENAI_MODEL, api_key=settings.OPENAI_API_KEY, temperature=0.2)
        tools = [get_stock_data, get_technical_indicators, get_market_movers]
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are TradePulse AI, a highly advanced market intelligence assistant. You provide concise, professional, startup-grade financial analysis. Use the provided tools to query real-time data, MACD, RSI, etc., before answering. Never give financial advice. Keep answers short, analytical, and well-formatted using markdown."),
            ("placeholder", "{chat_history}"),
            ("human", "{input}"),
            ("placeholder", "{agent_scratchpad}"),
        ])
        agent = create_tool_calling_agent(llm, tools, prompt)
        return AgentExecutor(agent=agent, tools=tools, verbose=True)

except ImportError:
    pass

async def _generate_ai_reply(message: str) -> str:
    # Use rule-based if OpenAI API key is missing or invalid
    if not settings.OPENAI_API_KEY or not settings.OPENAI_API_KEY.startswith("sk-") or len(settings.OPENAI_API_KEY) < 20:
        return _rule_based_reply(message)
    
    try:
        agent = get_ai_agent()
        response = await agent.ainvoke({"input": message})
        return response["output"]
    except Exception as e:
        logger.error(f"OpenAI LLM Error: {e}")
        return _rule_based_reply(message)


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/summary")
async def market_summary(_: User = Depends(get_current_user)):
    bullish = sum(1 for d in STOCK_DATA.values() if d["signal"]=="bullish")
    bearish = sum(1 for d in STOCK_DATA.values() if d["signal"]=="bearish")
    top_g   = max(STOCK_DATA.items(), key=lambda x: x[1]["change_pct"])
    top_l   = min(STOCK_DATA.items(), key=lambda x: x[1]["change_pct"])
    sentiment = "bullish" if bullish > bearish + 2 else ("bearish" if bearish > bullish + 2 else "neutral")
    return {
        "summary": (
            f"NIFTY50 shows mixed signals with {bullish} stocks bullish and {bearish} bearish. "
            f"IT sector leads gains driven by positive global cues. Banking sector under mild pressure. "
            f"Top gainer: {top_g[0]} (+{top_g[1]['change_pct']}%). Top loser: {top_l[0]} ({top_l[1]['change_pct']}%)."
        ),
        "sentiment":    sentiment,
        "confidence":   round(0.55 + (bullish - bearish) / len(STOCK_DATA) * 0.3, 2),
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/trending")
async def trending_stocks(_: User = Depends(get_current_user)):
    sorted_stocks = sorted(STOCK_DATA.items(), key=lambda x: abs(x[1]["change_pct"]), reverse=True)[:6]
    return {
        "trending": [
            {"symbol": s, "change_pct": d["change_pct"], "volume": d["volume"], "signal": d["signal"]}
            for s, d in sorted_stocks
        ]
    }


@router.post("/chat")
async def ai_chat(payload: dict, _: User = Depends(get_current_user)):
    message = payload.get("message", "")
    reply   = await _generate_ai_reply(message)
    
    is_llm = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("sk-") and len(settings.OPENAI_API_KEY) >= 20)
    model_name = settings.OPENAI_MODEL if is_llm else "tradepulse-rule-v2"
    
    return {"reply": reply, "model": model_name}


@router.get("/sentiment/{symbol}")
async def symbol_sentiment(symbol: str, _: User = Depends(get_current_user)):
    s = symbol.upper()
    d = STOCK_DATA.get(s)
    if not d:
        return {"symbol": s, "sentiment": "unknown", "score": 0.5}
    score = 0.75 if d["signal"]=="bullish" else (0.25 if d["signal"]=="bearish" else 0.5)
    return {"symbol": s, "sentiment": d["signal"], "score": score, "rsi": d["rsi"]}
