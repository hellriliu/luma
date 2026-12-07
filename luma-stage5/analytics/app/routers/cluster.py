from collections import Counter, defaultdict

import numpy as np
from fastapi import APIRouter, Depends
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, require_admin
from app.config import Settings, get_settings
from app.domain import Listen, ProfileData
from app.firebase import get_db
from app.schemas import ClusterRunResponse, ErrorResponse
from app.services.clustering import cluster
from app.services.features import genre_list, profile_vector, track_matrix
from app.services.profile import build_profile

router = APIRouter(prefix="/api", tags=["cluster"])


@router.post(
    "/cluster/run",
    response_model=ClusterRunResponse,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Запустить K-Means для треков и пользователей (только admin)",
)
def run_clustering(
    _admin: CurrentUser = Depends(require_admin),
    db: firestore.Client = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ClusterRunResponse:
    """Пакетная операция: пересчитывает playsCount, профили всех пользователей и
    кластеры (tracks.clusterId, users.clusterId). Читает всю коллекцию listens —
    запускать вручную или по расписанию, не на каждый запрос."""
    tracks = repo.load_tracks(db)
    tracks_by_id = {t.id: t for t in tracks}
    all_listens = repo.load_all_listens(db)

    # 1. Счётчики прослушиваний (клиентам писать playsCount запрещено правилами)
    counts = Counter(listen.track_id for listen in all_listens)
    repo.save_plays_counts(db, {t.id: counts.get(t.id, 0) for t in tracks})

    # 2. Кластеры треков: аудиохарактеристики + one-hot жанра
    genres = genre_list(tracks)
    tracks_result = cluster(track_matrix(tracks, genres), settings.kmeans_k_min, settings.kmeans_k_max)
    if tracks_result is not None:
        repo.save_track_clusters(db, {t.id: label for t, label in zip(tracks, tracks_result.labels, strict=True)})

    # 3. Профили и кластеры пользователей (только существующие аккаунты)
    existing = repo.load_user_ids(db)
    by_user: dict[str, list[Listen]] = defaultdict(list)
    for listen in all_listens:
        by_user[listen.user_id].append(listen)
    playlists = repo.load_playlists_by_owner(db)

    profiles: dict[str, ProfileData] = {}
    for uid in sorted((set(by_user) | set(playlists)) & existing):
        liked, playlisted = playlists.get(uid, (set(), set()))
        profile = build_profile(by_user.get(uid, []), tracks_by_id, liked, playlisted)
        if profile is not None:
            profiles[uid] = profile
            repo.save_profile(db, uid, profile)

    uids = sorted(profiles)
    matrix = np.vstack([profile_vector(profiles[u], genres) for u in uids]) if uids else np.zeros((0, 4 + len(genres)))
    users_result = cluster(matrix, settings.kmeans_k_min, settings.kmeans_k_max)
    if users_result is not None:
        repo.save_user_clusters(db, dict(zip(uids, users_result.labels, strict=True)))

    return ClusterRunResponse(
        playsRecounted=len(tracks),
        profilesRebuilt=len(profiles),
        tracksClustered=len(tracks) if tracks_result else 0,
        tracksK=tracks_result.k if tracks_result else None,
        tracksSilhouette=round(tracks_result.silhouette, 4) if tracks_result else None,
        usersClustered=len(uids) if users_result else 0,
        usersK=users_result.k if users_result else None,
        usersSilhouette=round(users_result.silhouette, 4) if users_result else None,
    )
