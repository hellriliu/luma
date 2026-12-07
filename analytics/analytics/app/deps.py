"""Общие зависимости: период статистики с часовым поясом."""
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException, Query, status

MAX_PERIOD_DAYS = 366
DEFAULT_PERIOD_DAYS = 30


@dataclass(frozen=True)
class Period:
    start: date          # включительно (локальная дата пользователя)
    end: date            # включительно
    tz_name: str
    start_utc: datetime  # граница запроса к Firestore
    end_utc: datetime    # исключая


def resolve_period(start: date | None, end: date | None, tz_name: str) -> Period:
    try:
        tz = ZoneInfo(tz_name)
    except (ZoneInfoNotFoundError, ValueError) as error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Неизвестный часовой пояс") from error

    last = end or datetime.now(tz).date()
    first = start or last - timedelta(days=DEFAULT_PERIOD_DAYS - 1)
    if first > last:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Начало периода позже конца")
    if (last - first).days >= MAX_PERIOD_DAYS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"Период не длиннее {MAX_PERIOD_DAYS} дней")

    start_utc = datetime.combine(first, time.min, tzinfo=tz).astimezone(timezone.utc)
    end_utc = datetime.combine(last + timedelta(days=1), time.min, tzinfo=tz).astimezone(timezone.utc)
    return Period(first, last, tz_name, start_utc, end_utc)


def get_period(
    from_: date | None = Query(None, alias="from", description="Начало периода, YYYY-MM-DD"),
    to: date | None = Query(None, description="Конец периода, YYYY-MM-DD (включительно)"),
    tz: str = Query("UTC", description="Часовой пояс, например Europe/Riga"),
) -> Period:
    return resolve_period(from_, to, tz)
