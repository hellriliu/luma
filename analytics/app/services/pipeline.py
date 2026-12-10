"""Сбор данных пользователя из Firestore для расчёта профиля и рекомендаций."""
from dataclasses import dataclass

from google.cloud import firestore

from app import repo
from app.config import Settings
from app.domain import Listen, ProfileData, Track
from app.services.profile import build_profile
from app.services.recommend import Recommendation, recommend


@dataclass(frozen=True)
class UserState:
    tracks: list[Track]
    listens: list[Listen]
    profile: ProfileData | None


def load_user_state(db: firestore.Client, uid: str, settings: Settings) -> UserState:
    tracks = repo.load_tracks(db)
    listens = repo.load_listens(db, uid, limit=settings.profile_listens_limit)
    liked, playlisted = repo.load_playlist_tracks(db, uid)
    profile = build_profile(listens, {t.id: t for t in tracks}, liked, playlisted)
    return UserState(tracks=tracks, listens=listens, profile=profile)


def make_recommendation(db: firestore.Client, uid: str, settings: Settings, state: UserState) -> Recommendation:
    user_doc = repo.load_user(db, uid) or {}
    favorite = user_doc.get("favoriteGenre")
    # В «историю» для порога холодного старта не входят пропущенные треки;
    # из рекомендаций исключаются все уже встречавшиеся (в т.ч. пропущенные).
    meaningful = [listen for listen in state.listens if not listen.skipped]
    return recommend(
        profile=state.profile,
        tracks=state.tracks,
        listened_ids={listen.track_id for listen in state.listens},
        listen_count=len(meaningful),
        favorite_genre=favorite if isinstance(favorite, str) else None,
        min_listens=settings.cold_start_min_listens,
        size=settings.recommendations_size,
    )
