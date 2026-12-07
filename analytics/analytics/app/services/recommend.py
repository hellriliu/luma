"""Рекомендации (content-based filtering): косинусное сходство между вектором профиля
пользователя и векторами треков, прослушанные исключаются. Для новых пользователей —
холодный старт: популярные треки по любимому жанру из онбординга."""
from dataclasses import dataclass

import numpy as np

from app.domain import ProfileData, Track
from app.services.features import genre_list, profile_vector, track_matrix

STRATEGY_PERSONALIZED = "personalized"
STRATEGY_COLD_START = "cold_start"


@dataclass(frozen=True)
class Recommendation:
    track_ids: list[str]
    strategy: str


def cosine_similarity(vector: np.ndarray, matrix: np.ndarray) -> np.ndarray:
    """Сходство вектора с каждой строкой матрицы; нулевые векторы дают 0."""
    if matrix.shape[0] == 0:
        return np.zeros(0)
    norms = np.linalg.norm(matrix, axis=1) * np.linalg.norm(vector)
    dots = matrix @ vector
    return np.divide(dots, norms, out=np.zeros_like(dots, dtype=float), where=norms > 0)


def _popular_first(tracks: list[Track]) -> list[Track]:
    # Детерминированно: сначала по прослушиваниям, затем по id
    return sorted(tracks, key=lambda t: (-t.plays_count, t.id))


def cold_start(tracks: list[Track], listened_ids: set[str], favorite_genre: str | None, size: int) -> Recommendation:
    candidates = [t for t in tracks if t.id not in listened_ids]
    ordered: list[Track] = []
    if favorite_genre:
        ordered.extend(_popular_first([t for t in candidates if t.genre == favorite_genre]))
    taken = {t.id for t in ordered}
    ordered.extend(_popular_first([t for t in candidates if t.id not in taken]))
    return Recommendation([t.id for t in ordered[:size]], STRATEGY_COLD_START)


def personalized(
    profile: ProfileData,
    tracks: list[Track],
    listened_ids: set[str],
    size: int,
) -> Recommendation:
    genres = genre_list(tracks)
    candidates = [t for t in tracks if t.id not in listened_ids]
    similarities = cosine_similarity(profile_vector(profile, genres), track_matrix(candidates, genres))
    # Сходство по убыванию, при равенстве — по id (стабильный порядок)
    order = sorted(range(len(candidates)), key=lambda i: (-similarities[i], candidates[i].id))
    return Recommendation([candidates[i].id for i in order[:size]], STRATEGY_PERSONALIZED)


def recommend(
    profile: ProfileData | None,
    tracks: list[Track],
    listened_ids: set[str],
    listen_count: int,
    favorite_genre: str | None,
    min_listens: int,
    size: int,
) -> Recommendation:
    """Мало истории (< min_listens) или нет профиля → холодный старт, иначе персональные."""
    if profile is None or listen_count < min_listens:
        return cold_start(tracks, listened_ids, favorite_genre, size)
    return personalized(profile, tracks, listened_ids, size)
