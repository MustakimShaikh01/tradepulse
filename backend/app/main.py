from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.logging import setup_logging
from app.api.v1 import auth, market, watchlist, alerts, portfolio, ai
from app.websocket import router as ws_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    # Startup: connect to Redis, init DB pool
    yield
    # Shutdown: close connections


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered trading intelligence platform for Indian markets.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# Routers
app.include_router(auth.router,      prefix="/v1/auth",      tags=["Auth"])
app.include_router(market.router,    prefix="/v1/market",    tags=["Market"])
app.include_router(watchlist.router, prefix="/v1/watchlists",tags=["Watchlist"])
app.include_router(alerts.router,    prefix="/v1/alerts",    tags=["Alerts"])
app.include_router(portfolio.router, prefix="/v1/portfolio", tags=["Portfolio"])
app.include_router(ai.router,        prefix="/v1/ai",        tags=["AI"])
app.include_router(ws_router, tags=["WebSocket"])


@app.get("/health", tags=["System"])
async def health():
    return {"status": "ok", "app": settings.APP_NAME}
