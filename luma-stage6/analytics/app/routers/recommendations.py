from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, get_current_user
from app.config import Settings, get_settings
from app.firebase import get_db
from app.schemas import ErrorResponse, ProfileModel, RecommendationsResponse
from app.services.pipeline import load_user_state, make_recommendation

router = APIRouter(prefix="/api", tags=["recommendations"])


@router.get(
    "/recommendations",
    response_model=RecommendationsResponse,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Персональные рекомендации («Luma под вас»)",
)
def get_recommendations(
    user: CurrentUser = Depends(get_current_user),
    db: firestore.Client = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> RecommendationsResponse:
    """Пересчитывает профиль и рекомендации, сохраняет их в users.profile и recommendations/{uid}."""
    state = load_user_state(db, user.uid, settings)
    recommendation = make_recommendation(db, user.uid, settings, state)
    repo.save_profile(db, user.uid, state.profile)
    repo.save_recommendations(db, user.uid, recommendation.track_ids)
    return RecommendationsResponse(
        trackIds=recommendation.track_ids,
        strategy=recommendation.strategy,  # type: ignore[arg-type]
        generatedAt=datetime.now(timezone.utc),
        profile=ProfileModel(**state.profile) if state.profile else None,
    )
