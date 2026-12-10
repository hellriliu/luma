"""Векторы признаков треков и профилей: аудиохарактеристики + one-hot жанра."""
import numpy as np

from app.domain import ProfileData, Track

BPM_MIN = 60.0
BPM_MAX = 200.0


def bpm_norm(bpm: float) -> float:
    """BPM → 0..1 (диапазон 60–200 ударов в минуту, значения за пределами обрезаются)."""
    return float(np.clip((bpm - BPM_MIN) / (BPM_MAX - BPM_MIN), 0.0, 1.0))


def genre_list(tracks: list[Track]) -> list[str]:
    """Жанры каталога в стабильном порядке (колонки one-hot)."""
    return sorted({t.genre for t in tracks if t.genre})


def track_vector(track: Track, genres: list[str]) -> np.ndarray:
    audio = [bpm_norm(track.bpm), track.energy, track.danceability, track.acousticness]
    one_hot = [1.0 if track.genre == g else 0.0 for g in genres]
    return np.array(audio + one_hot, dtype=float)


def track_matrix(tracks: list[Track], genres: list[str]) -> np.ndarray:
    if not tracks:
        return np.zeros((0, 4 + len(genres)))
    return np.vstack([track_vector(t, genres) for t in tracks])


def profile_vector(profile: ProfileData, genres: list[str]) -> np.ndarray:
    """Вектор вкуса в том же пространстве, что и треки: доли жанров вместо one-hot."""
    audio = [
        bpm_norm(profile["avgBpm"]),
        profile["avgEnergy"],
        profile["avgDanceability"],
        profile["avgAcousticness"],
    ]
    shares = [float(profile["genres"].get(g, 0.0)) for g in genres]
    return np.array(audio + shares, dtype=float)
