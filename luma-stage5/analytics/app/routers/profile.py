from fastapi import APIRouter, Depends
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, get_current_user
from app.config import Settings, get_settings
from app.firebase import get_db
from app.schemas import ErrorResponse, ProfileModel, ProfileResponse
from app.services.pipeline import load_user_state

router = APIRouter(prefix="/api", tags=["profile"])


@router.post(
    "/profile/rebuild",
    response_model=ProfileResponse,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Пересчитать музыкальный профиль текущего пользователя",
)
def rebuild_profile(
    user: CurrentUser = Depends(get_current_user),
    db: firestore.Client = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    state = load_user_state(db, user.uid, settings)
    repo.save_profile(db, user.uid, state.profile)
    return ProfileResponse(
        profile=ProfileModel(**state.profile) if state.profile else None,
        listenCount=len(state.listens),
    )
