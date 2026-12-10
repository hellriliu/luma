import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routers import account, admin, cluster, profile, recommendations, stats

logger = logging.getLogger("luma.analytics")
settings = get_settings()

app = FastAPI(
    title="Luma Analytics API",
    version="0.1.0",
    description="Аналитический модуль Luma: профиль вкуса, рекомендации, K-Means, статистика. "
    "Все эндпоинты (кроме /healthz) требуют заголовок Authorization: Bearer <Firebase ID token>.",
)

# CORS: только разрешённые origin (в проде — https-адрес сайта)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    allow_credentials=False,
    max_age=600,
)


@app.middleware("http")
async def security_headers(request: Request, call_next):  # type: ignore[no-untyped-def]
    """HTTPS-only (HSTS) и базовые заголовки безопасности (ТЗ: HTTPS для всех соединений)."""
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(Exception)
async def unhandled_error(request: Request, error: Exception) -> JSONResponse:
    # Подробности — только в логах; клиенту внутренние детали не раскрываем
    logger.exception("Необработанная ошибка: %s %s", request.method, request.url.path, exc_info=error)
    return JSONResponse(status_code=500, content={"detail": "Внутренняя ошибка сервера"})


@app.get("/healthz", tags=["service"], summary="Проверка работоспособности (без авторизации)")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


for module in (profile, recommendations, cluster, stats, admin, account):
    app.include_router(module.router)
