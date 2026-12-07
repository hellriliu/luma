from datetime import date, datetime, timezone

import pytest
from fastapi import HTTPException

from app.deps import resolve_period


def test_default_period_is_30_days_ending_today():
    period = resolve_period(None, None, "UTC")
    assert (period.end - period.start).days == 29


def test_utc_bounds_follow_timezone():
    # Рига зимой UTC+2: 1 ноября 00:00 местного = 31 октября 22:00 UTC
    period = resolve_period(date(2026, 11, 1), date(2026, 11, 2), "Europe/Riga")
    assert period.start_utc == datetime(2026, 10, 31, 22, 0, tzinfo=timezone.utc)
    assert period.end_utc == datetime(2026, 11, 2, 22, 0, tzinfo=timezone.utc)


def test_reversed_period_rejected():
    with pytest.raises(HTTPException) as error:
        resolve_period(date(2026, 11, 5), date(2026, 11, 1), "UTC")
    assert error.value.status_code == 422


def test_too_long_period_rejected():
    with pytest.raises(HTTPException) as error:
        resolve_period(date(2025, 1, 1), date(2026, 11, 1), "UTC")
    assert error.value.status_code == 422


def test_unknown_timezone_rejected():
    with pytest.raises(HTTPException) as error:
        resolve_period(None, None, "Mars/Olympus")
    assert error.value.status_code == 422
