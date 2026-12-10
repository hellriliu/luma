"""Pydantic-схемы ответов API (имена полей — camelCase, как в Firestore и на фронтенде)."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class ProfileModel(BaseModel):
    genres: dict[str, float]
    avgBpm: float
    avgEnergy: float
    avgDanceability: float
    avgAcousticness: float


class ProfileResponse(BaseModel):
    profile: ProfileModel | None
    listenCount: int


class RecommendationsResponse(BaseModel):
    trackIds: list[str]
    strategy: Literal["personalized", "cold_start"]
    generatedAt: datetime
    profile: ProfileModel | None  # на чём основаны рекомендации (None — истории нет)


class ClusterRunResponse(BaseModel):
    playsRecounted: int
    profilesRebuilt: int
    tracksClustered: int
    tracksK: int | None
    tracksSilhouette: float | None
    usersClustered: int
    usersK: int | None
    usersSilhouette: float | None


class GenreStat(BaseModel):
    genre: str
    count: int
    minutes: float
    share: float


class ArtistStat(BaseModel):
    artistId: str
    artistName: str
    count: int
    minutes: float


class DayActivity(BaseModel):
    date: str
    listens: int
    minutes: float


class HeatCell(BaseModel):
    weekday: int  # 0 = понедельник
    hour: int
    count: int


class ActivityResponse(BaseModel):
    byDay: list[DayActivity]
    heatmap: list[HeatCell]


class MonitoringResponse(BaseModel):
    users: int
    tracks: int
    listens: int
    listensLast24h: int
    errorsLast24h: int


class ErrorResponse(BaseModel):
    detail: str
