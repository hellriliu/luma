from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, require_admin
from app.firebase import get_db
from app.schemas import ErrorResponse, MonitoringResponse

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get(
    "/monitoring",
    response_model=MonitoringResponse,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Счётчики для админ-панели (только admin)",
)
def monitoring(
    _admin: CurrentUser = Depends(require_admin),
    db: firestore.Client = Depends(get_db),
) -> MonitoringResponse:
    day_ago = datetime.now(timezone.utc) - timedelta(days=1)
    return MonitoringResponse(
        users=repo.count_all(db, "users"),
        tracks=repo.count_all(db, "tracks"),
        listens=repo.count_all(db, "listens"),
        listensLast24h=repo.count_since(db, "listens", "startedAt", day_ago),
        errorsLast24h=repo.count_since(db, "errors", "createdAt", day_ago),
    )
