import pandas as pd
from fastapi import APIRouter, Depends
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, get_current_user
from app.deps import Period, get_period
from app.firebase import get_db
from app.schemas import ActivityResponse, ArtistStat, ErrorResponse, GenreStat
from app.services import stats

router = APIRouter(prefix="/api/stats", tags=["stats"])
_errors = {401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}, 422: {"model": ErrorResponse}}


def _frame(db: firestore.Client, uid: str, period: Period) -> pd.DataFrame:
    """Прослушивания пользователя за период (запрос по индексу userId + startedAt)."""
    listens = repo.load_listens(db, uid, start=period.start_utc, end=period.end_utc)
    tracks = repo.load_tracks_by_ids(db, {listen.track_id for listen in listens})
    return stats.listens_frame(listens, tracks)


@router.get("/genres", response_model=list[GenreStat], responses=_errors, summary="Популярность жанров")
def genres(
    user: CurrentUser = Depends(get_current_user),
    period: Period = Depends(get_period),
    db: firestore.Client = Depends(get_db),
) -> list[GenreStat]:
    return [GenreStat(**row) for row in stats.genre_stats(_frame(db, user.uid, period))]  # type: ignore[arg-type]


@router.get("/artists", response_model=list[ArtistStat], responses=_errors, summary="Топ исполнителей")
def artists(
    user: CurrentUser = Depends(get_current_user),
    period: Period = Depends(get_period),
    db: firestore.Client = Depends(get_db),
) -> list[ArtistStat]:
    return [ArtistStat(**row) for row in stats.artist_stats(_frame(db, user.uid, period))]  # type: ignore[arg-type]


@router.get("/activity", response_model=ActivityResponse, responses=_errors, summary="Активность по дням и часам")
def activity(
    user: CurrentUser = Depends(get_current_user),
    period: Period = Depends(get_period),
    db: firestore.Client = Depends(get_db),
) -> ActivityResponse:
    data = stats.activity_stats(_frame(db, user.uid, period), period.start, period.end, period.tz_name)
    return ActivityResponse(**data)  # type: ignore[arg-type]
