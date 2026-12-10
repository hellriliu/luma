"""Фабрики тестовых данных."""
from datetime import datetime, timezone

from app.domain import Listen, Track


def make_track(i: int, genre: str, bpm: float, energy: float, dance: float, acoustic: float, plays: int = 0,
               artist: str = "a1") -> Track:
    return Track(
        id=f"t{i}", title=f"Track {i}", artist_id=artist, artist_name=f"Artist {artist}", genre=genre,
        bpm=bpm, energy=energy, danceability=dance, acousticness=acoustic, duration_sec=200, plays_count=plays,
    )


def make_listen(track_id: str, completion: float = 100, when: datetime | None = None, user: str = "u1",
                skipped: bool = False) -> Listen:
    return Listen(
        user_id=user, track_id=track_id,
        started_at=when or datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc),
        listened_sec=completion * 2, completion_percent=completion, is_repeat=False, skipped=skipped,
    )


def catalog() -> list[Track]:
    """Три «мира»: спокойный ambient, танцевальный pop, тяжёлый rock."""
    return [
        make_track(1, "ambient", 70, 0.2, 0.25, 0.85, plays=5),
        make_track(2, "ambient", 64, 0.15, 0.20, 0.90, plays=9),
        make_track(3, "ambient", 72, 0.25, 0.30, 0.80, plays=1),
        make_track(4, "pop", 118, 0.80, 0.85, 0.15, plays=20),
        make_track(5, "pop", 124, 0.85, 0.90, 0.10, plays=30),
        make_track(6, "pop", 120, 0.78, 0.92, 0.12, plays=10),
        make_track(7, "rock", 140, 0.92, 0.50, 0.10, plays=7),
        make_track(8, "rock", 150, 0.95, 0.45, 0.08, plays=3),
        make_track(9, "rock", 135, 0.88, 0.48, 0.12, plays=4),
    ]
