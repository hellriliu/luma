"""Музыкальный профиль пользователя: распределение по жанрам и средние аудиохарактеристики,
взвешенные по проценту дослушивания и лайкам (ТЗ 4.1.1, «Аналитический блок», пункт б)."""
from collections import defaultdict
from collections.abc import Iterable

from app.domain import Listen, ProfileData, Track

# Вес лайка и добавления в плейлист относительно полностью дослушанного трека (= 1.0)
LIKE_WEIGHT = 2.0
PLAYLIST_WEIGHT = 0.5


def track_weights(
    listens: Iterable[Listen],
    liked_ids: set[str],
    playlist_ids: set[str],
) -> dict[str, float]:
    """Вес каждого трека для пользователя.

    Прослушивание: completion/100 (пропущенный на 5% трек почти ничего не весит,
    дослушанный — 1.0, повторные прослушивания суммируются).
    Лайк: +LIKE_WEIGHT. Трек только в плейлисте (без лайка): +PLAYLIST_WEIGHT.
    """
    weights: dict[str, float] = defaultdict(float)
    for listen in listens:
        completion = min(100.0, max(0.0, listen.completion_percent))
        weights[listen.track_id] += completion / 100.0
    for track_id in liked_ids:
        weights[track_id] += LIKE_WEIGHT
    for track_id in playlist_ids - liked_ids:
        weights[track_id] += PLAYLIST_WEIGHT
    return dict(weights)


def build_profile(
    listens: Iterable[Listen],
    tracks_by_id: dict[str, Track],
    liked_ids: set[str],
    playlist_ids: set[str],
) -> ProfileData | None:
    """None — если данных недостаточно (нет ни прослушиваний, ни лайков известных треков)."""
    weights = track_weights(listens, liked_ids, playlist_ids)

    genre_weight: dict[str, float] = defaultdict(float)
    total = 0.0
    sums = {"bpm": 0.0, "energy": 0.0, "danceability": 0.0, "acousticness": 0.0}

    for track_id, weight in weights.items():
        track = tracks_by_id.get(track_id)
        if track is None or weight <= 0:
            continue  # трек удалён из каталога
        total += weight
        genre_weight[track.genre] += weight
        sums["bpm"] += track.bpm * weight
        sums["energy"] += track.energy * weight
        sums["danceability"] += track.danceability * weight
        sums["acousticness"] += track.acousticness * weight

    if total <= 0:
        return None

    return ProfileData(
        genres={g: round(w / total, 4) for g, w in sorted(genre_weight.items()) if g},
        avgBpm=round(sums["bpm"] / total, 2),
        avgEnergy=round(sums["energy"] / total, 4),
        avgDanceability=round(sums["danceability"] / total, 4),
        avgAcousticness=round(sums["acousticness"] / total, 4),
    )
