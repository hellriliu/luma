"""Простые структуры данных аналитики. Не зависят ни от Firebase, ни от FastAPI —
поэтому алгоритмы можно тестировать без облака."""
from dataclasses import dataclass
from datetime import datetime
from typing import TypedDict


@dataclass(frozen=True)
class Track:
    id: str
    title: str
    artist_id: str
    artist_name: str
    genre: str
    bpm: float
    energy: float
    danceability: float
    acousticness: float
    duration_sec: float
    plays_count: int = 0


@dataclass(frozen=True)
class Listen:
    user_id: str
    track_id: str
    started_at: datetime  # с часовым поясом (UTC)
    listened_sec: float
    completion_percent: float  # 0..100
    is_repeat: bool
    skipped: bool


class ProfileData(TypedDict):
    """Профиль вкуса — формат поля users.profile (см. модель данных, этап 1)."""

    genres: dict[str, float]
    avgBpm: float
    avgEnergy: float
    avgDanceability: float
    avgAcousticness: float
